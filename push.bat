@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1

set "current_ref="
for /f "delims=" %%B in ('git symbolic-ref --quiet HEAD') do set "current_ref=%%B"
setlocal EnableDelayedExpansion
if not "!current_ref!"=="refs/heads/main" goto wrong_branch
endlocal

git fetch origin || goto failed
git merge --ff-only --no-overwrite-ignore origin/main || goto failed
git add -A || goto failed

git diff --cached --quiet
if errorlevel 2 goto failed
if errorlevel 1 (
    git commit -m "Refresh SENTINEL dashboard styling" || goto failed
) else (
    echo No changes to commit.
)

git push origin main || goto failed
popd
exit /b 0

:wrong_branch
echo Switch to the main branch before running push.bat.
:failed
popd
exit /b 1
