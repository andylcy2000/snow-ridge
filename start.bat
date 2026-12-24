@echo off
cd /d "%~dp0"
echo Ski game: http://localhost:8765  (close this window to stop)
python serve.py --open
pause
