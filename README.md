# Server node.js for API

This Node.js server allows you to:
  - Back up GladysAssistant databases
  - Restore backed-up databases
  - Upload executable scripts from Gladys

## Project Structure

project\
├─ server-api *fastify* //# Code Fastify\
&nbsp;&nbsp; ├─ index.js\
&nbsp;&nbsp; ├─ package.json\
&nbsp;&nbsp; ├─ js   # API docker (Docker container) \
&nbsp;&nbsp; &nbsp;&nbsp; ├─ server.js\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ modules/ contains the uploaded js scripts\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ test.js\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ node_modules/ //for the imported modules\
&nbsp;&nbsp; ├─ python-service/  # API Python (container docker)\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ gunicorn  # web server security\   
&nbsp;&nbsp; &nbsp;&nbsp; ├─ app.py # Flask\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ requirements.txt\
&nbsp;&nbsp; ├─ lua   # Serveur LUA  \
&nbsp;&nbsp; &nbsp;&nbsp; ├─ app.lua # LUA server docker\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ modules/  containing the Lua scripts\
&nbsp;&nbsp; &nbsp;&nbsp; &nbsp;&nbsp; ├─ file.lua \
&nbsp;&nbsp; ├─ scripts/  External scripts (.py, .sh, .lua)\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ test.py\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ test.sh\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ list_files_vol.sh  //display container named python_packages\
&nbsp;&nbsp; ├─ server-api-compose.yml\
&nbsp;&nbsp; ├─ .env\
&nbsp;&nbsp; ├─ src/\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ save.sh   //scripts performing backups & restores\  
&nbsp;&nbsp; &nbsp;&nbsp; ├─ restore.sh\
      
## Features
 
- [ ] http://**IP SERVER**:3004/backup/\<web, data, bd\> // to back up databases\
- [ ] http://**IP SERVER**:3004/upload // uploading db, py, sh, lua files, ...\
- [ ] http://**IP SERVER**:3004/restore\<web, data, bd\> // to restore databases\
- [ ] http://**IP SERVEUR**:3004/load_db // to download the database backups\
- [ ] http://**IP SERVER**:3004/script/\<SCRIPT_NAME ARG1 ARG2...\> // to run a script\
      // If an argument is composed of several words, it must be surrounded by quotation marks\
      // so that The shell considers it as a single argument.\
 - [ ] http://**IP SERVER**:3004/add_mod_py/\<MODULE PYTHON NAME\> // to add a module to requirements.txt\
      // note: if the installation is done under Docker\
 - [ ] http://**IP SERVER**:3004/add_mod_js/url=\<URL GIT REPOSITORY\>?name=<NAME> // to add a node module\
      // note: if the installation is done under Docker\
 - [ ] http://**IP SERVER**:3004/ct/\<CONTAINER NAME\>/<COMMAND\> // to stop, start, restart containers\
      // note: if the installation is done under Docker\
 - [ ] http://**IP SERVER**:3004/script/list_files_vol.sh // to display the CT *python_packages*

## Installation & execution
**Important: The installation must be performed on the server hosting Gladys Assistant.**

  **Using Git**\
  *cd /opt*\
  *git clone https://github.com/mgrafr/server-api.git server-api* \
  *cd server-api*
  *node index.js*

  **Downloading server-api from GitHub**\
  - *cd /opt*\
  - *wget "https:\/\/github.com/mgrafr/server-api/archive/refs/heads/main.zip"*
  - *unzip main.zip*
  - *mv server-api-main server-api*
  - 
  **Using Docker:**\
  - *docker pull ghcr.io/mgrafr/server-api:1.0.2 // github*
  - *docker pull ghcr.io/mgrafr/python-service:1.0.2 // github*\
   or at docker.io
  - *pull mgrafr/server-api:v8 // docker hub*
  - *pull mgrafr/python-service:v2 // docker hub*\
   execution:
  - *cd /opt/server-api*
  - *wget "https:\/\/github.com/mgrafr/server-api/blob/dev/server-api-compose.yml"*
  - *docker compose -f server-api-compose up-build -d*

**environment variables**\
   Contents of the .env file
 - *CT_LUA=mgrafr/docker-lua // or ghcr.io/mgrafr/docker-lua* 
 - *PORT_SERVER-API=3004*
  
# Using Gladys assistant



**en français:**
Ce serveur node js permet:\
  - de sauvegarder les bases de données de GladysAssistant\
  - de restaurer les bases de données sauvegardées\
  - de télécharger des scripts exécutable depuis Gladys

## Structure du projet

project\
 ├─ server-api *fastify*    # Code Fastify\
&nbsp;&nbsp; ├─ index.js\
&nbsp;&nbsp; ├─ package.json\
&nbsp;&nbsp; ├─ js   # API docker (Conteneur Docker) \
&nbsp;&nbsp; &nbsp;&nbsp; ├─ server.js\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ modules/ contient les scripts js téléversés\
&nbsp;&nbsp; &nbsp;&nbsp; &nbsp;&nbsp; ├─ test.js\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ node_modules/ pour les modules importés\
&nbsp;&nbsp; ├─ python-service   # API Python (Conteneur Docker) \
&nbsp;&nbsp; &nbsp;&nbsp; ├─ gunicorn //  sécurisation serveur web\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ app.py // Flask\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ requirements.txt\
&nbsp;&nbsp; ├─ lua   Serveur LUA Seulement Conteneur Docker\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ modules/ contains the uploaded js scripts\
&nbsp;&nbsp; &nbsp;&nbsp; &nbsp;&nbsp; ├─ file.lua \
&nbsp;&nbsp; ├─ scripts/         Scripts externes (.py, .sh,)\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ test.py\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ test.sh\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ list_files_vol.sh  //afficher conteneur nommé python_packages\
&nbsp;&nbsp; ├─ server-api-compose.yml\
&nbsp;&nbsp; ├─ .env\
&nbsp;&nbsp; ├─ src/\
&nbsp;&nbsp; &nbsp;&nbsp; ├─ save.sh   //scripts effectuant les sauvegardes & restaurations\  
&nbsp;&nbsp; &nbsp;&nbsp; ├─ restore.sh\
 
 ##  Fonctionnalités
 
 - [ ] http://**IP SERVEUR**:3004/backup/\<web, data, bd\> // pour sauvegarder les bases de données\
 - [ ] http://**IP SERVER**:3004/upload // téléversement de fichiers db,py,sh,lua, ...\
 - [ ] http://**IP SERVEUR**:3004/restore/\<web, data, bd\> // pour restaurer les bases de données\
 - [ ] http://**IP SERVEUR**:3004/load_db // pour télécharger les sauvegardes des bases de données\
 - [ ] http://**IP SERVEUR**:3004/script/<NOM_SCRIPT ARG1 ARG2...\> // pour exécuter un script\
       // si un argument est composé de plusieurs mots il faut l’entourer de guillemets pour que\
       // le shell le considère comme un seul argument.\
  - [ ] http://**IP SERVEUR**:3004/add_mod_py/\<NOM DU MODULE PYTHON\> // pour ajouter un module à requirements.txt\
       // note : si l'installation est effectuée sous Docker\
  - [ ] http://**IP SERVER**:3004/add_mod_js/url=\<URL GIT REPO\>?name=<NOM> // pour ajouter un module node\
      // note: if the installation is done under Docker\
  - [ ] http://**IP SERVER**:3004/ct/\<CONTAINER NAME\>/\<COMMAND\> // pour stop, start, restart conteneurs\
       // note : si l'installation est effectuée sous Docker\
  - [ ] http://**IP SERVER**:3004/script/list_files_vol.sh // pour afficher le CT *python_packages*\
  
## Installation & exécution
 **importannt:l’installation doit être faite sur le serveur hebergeant Gladys assitant** \
 *Running Lua scripts is only possible after installing the "docker-lua" container*

**avec git**\
 *cd /opt*\
 *git clone https://github.com/mgrafr/server-api.git server-api* \
 *cd server-api*\
 *node index.js // démarrage de server-api*
 
 **en téléchargent server-api depuis github**\
- *cd /opt*
- *wget "https:\/\/github.com/mgrafr/server-api/archive/refs/heads/main.zip"*
- *unzip main.zip*
- *mv server-api-main server-api*

 **avec Docker**\
- *docker pull ghcr.io/mgrafr/server-api:1.0.2 // github*
- *docker pull ghcr.io/mgrafr/python-service:1.0.2 // github*\
  ou chez docker.io
- *pull mgrafr/server-api:v8 // docker hub*
- *pull mgrafr/python-service:v2 // docker hub*
- *cd /opt/server-api*
- *wget https:\/\/github.com/mgrafr/server-api/blob/dev/server-api-compose.yml*
- *docker compose -f server-api-compose up-build -d*

 **variables d’environnement**\
 Contenu du fichier .env
 - *CT_LUA=mgrafr/docker-lua // ou  ghcr.io/mgrafr/docker-lua* 
 - *PORT_SERVER-API=3004*

   *Doumentation*
   https://server-api.readthedocs.io/fr/latest/
 # Utilisation avec Gladys assistant

 **exemples**

 -envoi d'une notification Pushover:

  **créer un script bash:**

   <img width="473" height="302" alt="image" src="https://github.com/user-attachments/assets/700f14ea-c687-43de-9aa9-d8054e21bead" />

   **Uploader le script dans serveur-api à partir de votre navigateur::**

   <img width="613" height="268" alt="image" src="https://github.com/user-attachments/assets/5da0eb88-30e3-49b1-a433-a25db302f1a5" />

   **Faire une requete API HTTP**

   **<img width="865" height="508" alt="image" src="https://github.com/user-attachments/assets/9f49c552-1a4c-4bfd-8bb5-5da8610cab3c" />**

   **Accusé de reception du Push envoyé**
  
    <img width="781" height="161" alt="image" src="https://github.com/user-attachments/assets/f0b06452-8eec-40a0-a0a9-0939e509e61e" />

