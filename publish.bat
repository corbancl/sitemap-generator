@echo off
echo ========================================
echo   网站地图生成器 - GitHub 发布脚本
echo ========================================
echo.
echo [步骤] 手动发布到 GitHub
echo.
echo 1. 打开浏览器访问: https://github.com/new
echo 2. 输入仓库名: sitemap-generator
echo 3. 不要勾选 "Add a README file"
echo 4. 点击 "Create repository"
echo.
echo 5. 复制仓库地址后，按任意键继续...
pause >nul
echo.
echo 请粘贴 GitHub 用户名:
set /p USERNAME="用户名: "
echo.
echo 正在配置远程仓库...
cd /d "%~dp0"
git remote remove origin 2>nul
git remote add origin https://github.com/%USERNAME%/sitemap-generator.git
echo.
echo 正在推送到 GitHub...
git branch -M main
git push -u origin main
echo.
echo ========================================
echo   发布完成！
echo ========================================
echo 仓库地址: https://github.com/%USERNAME%/sitemap-generator
pause
