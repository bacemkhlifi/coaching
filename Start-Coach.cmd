@echo off
cd /d "%~dp0"
echo Rabii Khlifi - site local
echo Gardez cette fenetre ouverte pendant l'utilisation du site.
echo Site : http://127.0.0.1:4178
echo Administration : http://127.0.0.1:4178/admin
node server.mjs
if errorlevel 1 pause
