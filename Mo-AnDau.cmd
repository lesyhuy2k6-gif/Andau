@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title ĂnĐâu - Chạy trên máy
pushd "%~dp0" || goto folderError
if not exist "package-lock.json" goto folderError
where node.exe >nul 2>&1 || goto needNode
where npm.cmd >nul 2>&1 || goto needNode
node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)"
if errorlevel 1 goto needNode

if not exist "node_modules\.bin\vite.cmd" goto install
if not exist "node_modules\.andau-lock" goto install
fc /b "package-lock.json" "node_modules\.andau-lock" >nul 2>&1
if not errorlevel 1 goto launch

:install
echo Đang cài thư viện cho ĂnĐâu. Vui lòng giữ kết nối Internet...
call npm.cmd ci --include=dev --include=optional --no-audit --no-fund
if errorlevel 1 goto installError
copy /y "package-lock.json" "node_modules\.andau-lock" >nul

:launch
echo Giữ cửa sổ này mở. Nhấn Ctrl+C khi muốn dừng.
echo Nếu trình duyệt chưa tự mở, hãy mở địa chỉ ở dòng Local bên dưới.
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 goto launchError
popd
exit /b 0

:needNode
echo Hãy cài Node.js LTS từ https://nodejs.org/ rồi mở lại tệp này.
echo Cần Node.js 22.12 trở lên và npm. Bạn cũng có thể mở AnDau.html để xem ngay.
goto failed

:installError
echo Chưa cài được thư viện. Kiểm tra mạng và quyền ghi thư mục rồi thử lại.
goto failed

:launchError
echo Không thể chạy web. Xem thông báo của npm phía trên.
goto failed

:folderError
echo Hãy mở tệp này trong thư mục mã nguồn trên nhánh main, cạnh package-lock.json.
echo Nếu dùng tệp ZIP, hãy giải nén cả thư mục trước.
pause
exit /b 1

:failed
popd
pause
exit /b 1
