powershell -Command "(Get-Content 'C:\pinokio\api\SENTINEL.git\ui\src\components\AppModeNavigation.tsx') -replace '^        M$','        S' | Set-Content 'C:\pinokio\api\SENTINEL.git\ui\src\components\AppModeNavigation.tsx'"
npm run build
git add -A
git commit -m "Dashboard sidebar glow, quick actions, prompt library type colors"