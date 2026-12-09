@echo off
echo.
echo ========================================
echo   Bom Dia com Dividendos — Deploy
echo ========================================
echo.
echo Compilando e publicando no GitHub Pages...
echo.
npm run deploy
echo.
if %ERRORLEVEL% EQU 0 (
    echo ========================================
    echo   SUCESSO! Site publicado em:
    echo   https://hmisalesDesigner.github.io/Renda-Variavel
    echo ========================================
) else (
    echo ========================================
    echo   ERRO no deploy. Verifique a conexao
    echo   com o GitHub e tente novamente.
    echo ========================================
)
echo.
pause
