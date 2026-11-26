// Optional user-owned private HTTPS access. This configures Tailscale Serve;
// it never enables Funnel and therefore never exposes SENTINEL publicly.
module.exports = async (kernel) => {
  const os = require("os")
  const tailscale = kernel.which("tailscale") || "tailscale"
  const isWindows = kernel.platform === "win32"
  const powershell = kernel.which("powershell") || "powershell"
  const windowsUsername = kernel.envs.USERNAME || os.userInfo().username
  const windowsUser = [kernel.envs.USERDOMAIN, windowsUsername]
    .filter(Boolean)
    .join("\\")
  const setupCommand = isWindows ? {
    _: [
      powershell,
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      "scripts/tailscale_windows_setup.ps1",
      "-TailscalePath",
      tailscale,
      "-Port",
      "{{args.port}}",
      "-UserId",
      windowsUser,
    ],
  } : {
    _: [
      tailscale,
      "serve",
      "--bg",
      "--yes",
      "--https=443",
      "http://127.0.0.1:{{args.port}}",
    ],
  }

  return {
    run: [{
      when: "{{!which('tailscale')}}",
      method: "input",
      params: {
        title: "Install Tailscale first",
        description: "Install the free Tailscale app from https://tailscale.com/download on this computer, sign in to your own account, then run this action again.",
      },
      next: null,
    }, {
      // The launcher keeps this action visible while SENTINEL is stopped so
      // users can discover it. Route creation must still wait for start.js to
      // capture the actual dynamic server port.
      when: "{{which('tailscale') && !args.port}}",
      method: "input",
      params: {
        title: "Start SENTINEL first",
        description: "Tailscale is installed. Start SENTINEL, then return to its Pinokio page and choose Secure Remote Access again. The action will use SENTINEL's actual running port.",
      },
      next: null,
    }, {
      when: "{{which('tailscale') && args.port}}",
      method: "shell.run",
      params: {
        path: ".",
        sudo: true,
        // Windows additionally registers one fixed, on-demand scheduled task.
        // Later SENTINEL starts can ask Task Scheduler to restore this exact
        // route without another UAC prompt. Other platforms use Tailscale's
        // native persistent background Serve configuration directly.
        message: setupCommand,
      },
    }, {
      when: "{{which('tailscale') && args.port}}",
      method: "json.set",
      params: {
        "app/settings/remote_access.json": {
          version: 3,
          enabled: true,
          target_port: "{{args.port}}",
          pinokio_port_lock: true,
          windows_restore_task: isWindows,
          windows_restore_task_name: isWindows
            ? "SENTINEL Tailscale Serve"
            : null,
        },
      },
    }, {
      when: "{{which('tailscale') && args.port}}",
      method: "notify",
      params: {
        html: "Private SENTINEL access is ready. Future SENTINEL starts will restore it automatically without another approval prompt. Open SENTINEL Settings → Notifications to copy or scan the secure URL and finish phone notification setup.",
      },
    }],
  }
}
