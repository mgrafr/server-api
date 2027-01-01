0. Infos pour bien débuter
--------------------------
*Cette application , une API qui permet de lancer des scripts sh, py, js & lua depuis Gladys Assistant*


0.1	Prérequis, installation : différents choix
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

0.1.1 installation docker indépendante de Gladys 
================================================
télécharger les images docker selon votre besoin: 

-	image du serveur, obligatoire : :darkblue:`docker pull ghcr.io/mgrafr/server-api:1.0.3`
-  image du conteneur Python (application sh & py) :  :darkblue:`docker pull ghcr.io/mgrafr/python-service:1.0.4`
-  image du conteneur LUA 'scripts lua uniquement : :darkblue:`docker pull ghcr.io/mgrafr/docker-lua:1.0.1`
-  image du conteneur node js : :adrkblue:`docker pull ghcr.io/mgrafr/docker-js:1.0.1`

Exemple pour server-api, avec la console en root:

.. code-block::

   docker pull docker pull ghcr.io/mgrafr/server-api:1.0.3

|image10|

0.1.1.1 installation avec git
"""""""""""""""""""""""""""""
.. admonition:: Installation du référentiel

   - aller dans le répertoire /opt 

   - cloner le référentiel  :darkblue:`server-api`

   .. code-block:: 

     cd /opt
     git clone https://github.com/mgrafr/server-api.git server-api

  |image11| 

0.1.1.2 installation depuis l'archive zip
"""""""""""""""""""""""""""""""""""""""""
.. admonition:: téléchargement & extraxtion

   - aller dans le répertoire /opt 

   - télécharger le code

   .. code-block:: 

      cd /opt 
      wget wget https://github.com/mgrafr/server-api/archive/refs/heads/main.zip
      unzip main.zip
      mv server-api-main server-api

   |image12|

0.1.1.3 Docker compose
""""""""""""""""""""""
   - Suivant vos besoins python, bash, lua ou javascript, supprimer les services qui seront inutilisés; chaque service est un conteneur.

    - python-service pour python
    - lua pour LUA
    - js pour javascript node
    - python_packages (conteneur nommé, lié à python-service)
    - lua_modules (conteneur nommé, lié à lua)
   
   .. note:: 

      en supprimant le service python-service ou le service lua , supprimer aussi le onteneur nommé associé
   
   .. code-block:: 

      services:
        api:
          image: ghcr.io/mgrafr/server-api:1.0.3
      # container_name: python-service  image: mgrafr/server-api:v9
          container_name: server-api
          ports:
            - " ${PORT_WEB_SERVER_API:-3004}:3004"
          environment:
            - NODE_ENV=production
            - USER=root
          volumes:
            - /opt/server-api:/fastify
            - /var/run/docker.sock:/var/run/docker.sock
            - /var/lib/gladysassistant:/var/lib/gladysassistant
          restart: unless-stopped

        python-service:
          image: mgrafr/python-service:v4
      #   image: ghcr.io/mgrafr/python-service:1.0.4
          container_name: python-service
          ports:
            - "${PORT_WEB_PY_SERVICE}:5004"
          environment:
            - NODE_ENV=production
            - PYTHONUNBUFFERED=1
          volumes:
            - /opt/server-api/scripts:/opt/server-api/scripts
            - /opt/server-api/python-service/requirements.txt:/app/requirements.txt
            - python_packages:/opt/venv/lib/python3.12/site-packages # Garde les paquets en cache
          command: >
            sh -c "pip install --no-cache-dir --break-system-packages -r requirements.txt && \
            gunicorn app:app --bind 0.0.0.0:5004"
          restart: unless-stopped
        lua:
          image: mgrafr/docker-lua:v2  # Image avec Lua + Luarocks
          # image: ghcr.io/mgrafr/docker-lua:1.0.2
          container_name: docker-lua
          volumes:
            - /opt/server-api/lua/scripts:/app/scripts  # Montage des scripts locaux
            - lua_modules:/usr/share/lua/5.4/luarocks # Montage moudules luarocks 
          ports:
            - "${PORT_WEB_LUA}:5014"   # Expose le port 5104 du conteneur sur le port 5104 de l'hôte
        js:
          image: mgrafr/docker-js:v1  # Image docker.io
          image: ghcr.io/mgrafr/docker-js:1.0.1
          container_name: js
          volumes:
            - /opt/server-api/js/modules:/app/modules  # Monte le dossier local dans modules
            - /opt/server-api/js/node_modules:/app/node_modules  # Monte le dossier local dans node_modules
          ports:
            - "${PORT_WEB_JS}:5024"
      volumes:
        python_packages:
        lua_modules:  # modules luarocks 
 
   |image13|
   
0.1.1.4 Lancement du serveur d'api 
"""""""""""""""""""""""""""""""""" 
.. code-block::

   (sudo)docker compose -f server-api-compose.yml up -d
   
|image14|   
   
|image15| 

0.1.1.5 Les serveurs python, lua et js 
""""""""""""""""""""""""""""""""""""""
serveur LUA

|image43| 

Serveur Python

|image70|

Serveur JS

|image71| 

0.1.1.6 Chemin de la BD de Gladys
"""""""""""""""""""""""""""""""""
Le chemin est choisi dans gladys-compose.yml lors des son installation.

La sauvegarde de la base de données par server-api dépend donc de son emplacement; le fichier "save.sh" qui effectue la sauvegarde accepte 2 emplacements:
- /var/lib/gladysassistant
- /var/gladysassistant

.. important::

   Si un autre chemin est choisi, FAIRE UN LIEN SYMBOLIQUE VERS /var/lib/gladysassistant ou /var/gladysassistant

   .. code-block::

      ln -s <REPERTOIRE DE GLADYSASSISTANT DIFFERENT> /var/lib/gladysassistant  // ou /var/gladysassistant

0.1.2 Exécution sans docker
===========================
.. note:: 

   Les serveurs SERVER-API et JS peuvent fonctionner sans Docker si nodejs est installé;ces serveurs restent indépendant et chacun ne peut éxécuter que certaines taches:

   **server-api**  SEUL permet la sauvegarde et la restauration des bases de données, requêtes /backup_bd et restore_bd

   Le serveurs PYTHON et LUA peuvent éxécuter des scripts si python et lua sont installés; exemple, 
   
   .. code-block::
   
      curl -H 'Content-Type: application/json'   --json '{"file": "main.lua"}'   http://192.168.1.131:5014/run/

.. IMPORTANT::

      pour un fonctionnement correct, indiquer à server-api que l'adresse des serveurs se trouve à l'ip 127.0.0.1

   .. code-block::

      echo 127.0.0.1   python-service  >>  /etc/hosts
      echo 127.0.0.1   lua  >>  /etc/hosts 

0.1.2.1 Lancement du serveur d'api 
"""""""""""""""""""""""""""""""""" 
.. code-block::

   cd /opt/server-api
   (sudo)node index.js  

0.1.2.2 Lancement du serveur Python
"""""""""""""""""""""""""""""""""""
.. code-block::

   cd /opt/server-api/python-service
   (sudo)python3 app.py

0.1.2.3 Lancement du serveur LUA
""""""""""""""""""""""""""""""""
.. code-block::

   cd /opt/server-api/lua
   (sudo)lua5.4 app.lua  //si besoin modifier la version de lua

0.1.2.3 Lancement du serveur JS
"""""""""""""""""""""""""""""""   
.. code-block::

   cd /opt/server-api/js
   (sudo)node server.js
   
0.2 Requêtes en http
^^^^^^^^^^^^^^^^^^^^
Depuis un navigateur ou depuis Gladys Assistant:

.. code-block::

   http://<IP de SERVER-API>/<COMMANDE>/<ARGUMENTS1 ARGUMENT2 ...>

0.2.1 Commandes
===============
.. admonition:: liste des commandes:

   +----------------+----------------------------------------------+
   | /              |  *statut du server*                          |
   +----------------+----------------------------------------------+
   | /upload        |  *téléverser un fichier vers le serveur*     |
   +----------------+----------------------------------------------+
   | /backup/<>     |  *sauvegarde des bases de données de Gladys* |
   +----------------+----------------------------------------------+
   | /load_db       |  *Pour choisir une sauvegarde depuis un PC*  |
   +----------------+----------------------------------------------+
   | /restore/<>    |  *restauration des bases de données Gladys*  |
   +----------------+----------------------------------------------+
   | /script/<>     |  *exécution d'un script*                     |
   +----------------+----------------------------------------------+
   | /script/list<> |  *afficher le contenu des conteneurs nommés* |
   +----------------+----------------------------------------------+
   | /add_module<><>|  *ajout d'un package python js ou lua*       |
   +----------------+----------------------------------------------+
   | /add_mod_js<>  |  *ajout d'un package js par url(au lieu npm)*|
   +----------------+----------------------------------------------+
   | /ct/<>/        |  *'start', 'restart', 'stop' d'un conteneur* |
   +----------------+----------------------------------------------+

0.2.2 Usages des commandes
==========================
.. admonition:: **/**     //vérifier le bon fonctionnement du serveur

   .. code-block::

      /   

   réponse : {"statut":"OK"}

.. admonition:: **/upload**   //téléverser un fichier vers le serveur

   Suivant leur extension, les fichiers sont stockés dans le bon réperoire 

    |image30|  

   .. code-block::

      /upload  

   |image16| 

   **réponse** : {"message":"Fichier enregistré avec succès","filename":"<NOM DU FICHIER>}
 
.. admonition:: **/backup/<OPTION>**  //sauvegarde des bases de données de Gladys

   - OPTIONS:
    -  web: à partir d'un navigateur; 
    -  data: vers /data 
    -  bd: vers le dossier publique de serveur /opt/server-api/public
   
   .. code-block::

      /backup/<OPTION>   
      
   **réponse** , option "web" 
   
   |image17| 

   **réponse** , option "data"

   |image48|

   .. note::

      Pour une approche plus fiable, :darkblue:`.backup` la commande intégrée de SQLite  est utilisée. Cela garantit que la base de données reste dans un état cohérent lors de la création de la sauvegarde.

.. admonition:: **/load_db**  // Pour choisir une sauvegarde faite avec l'option "bd"
   
    Les sauvegardes avec l'option "bd" sont stockées dans le répertoire "public" du serveur et peuvent être téléchargées depuis un navigateur.

   .. code-block::

      /load_db  

   **réponse** :
   
   |image29|
   
.. admonition:: **/restore/<OPTION>**   //restauration des bases de données Gladys

   OPTIONS: 
   -  web: à partir d'un upload navigateur; 
      |image19| 
   -  data: à partir de la dernière sauvegarde enregistrée dans le server
      |image28| 
   -  bd: apès un */load_db*    
      |image29| 
  
   .. code-block::

      /restore/<OPTION>   
     
   **réponse** :{"lien":"Bases de données récupérées"}

   .. IMPORTANT::

      assurez-vous d’être d’accord pour remplacer la base de données existante, cette opération remplacera son contenu.Ci-dessous, le fichier téléversé par /upload ou /load_db, :darkblue:`.tar.gz` sera dézipé et supprimé lors de la restauration

      |image20|
      
.. admonition:: **/script/<SCRIPT.XX><ARG1 ARG2 ...**  //exécution d'un script

   -  XX : py, sh, js, lua  //extension des fichiers
   -  ARGX : arguments

   .. code-block::

      /script/<SCRIPT.XX><ARG1 ARG2 ARG3 +
 
   **réponses* :

   |image42| 

   |image44| 

   |image65| 

   .. note::

      Des scripts pour lister les modules python et lua existent dans scrips(pour python) & lua/scripts(pour modules lua)

.. admonition:: **/script/list_files_vol.sh**  //afficher le contenu du conteneur server-api_python_packages

   le conteneur est nommé et assure la persistance des packages python installés
   
   .. code-block::

      /script/list_files_vol.sh  

   **réponse** :

   |image18| 

.. admonition:: **/script/list_modules.lua  //afficher le contenu du conteneur server-api_modules_lua   

   le conteneur est nommé et assure la persistance des modules lua  installés
   
   .. code-block::

      /script/list_modules.lua  

   **réponse** :

   |image51| 

 .. admonition:: **/add_module/<TYPE>><NOM MODULE>** //ajout d'un package   

   .. code-block::

      /add_module/<TYPE>/<<NOM DU MODULE>

   .. note 

      TYPE:
      * py  : python
      * lua : lua
      * js  : js

   **réponses**
   
    - "info":"Le module <NOM MODULE> est déjà présent dans le fichier."
    -  {"succes":true,"message":"Ajout script scripts/sc.sh à CMD."}

    .. note::

       la commande bash est enregistrée dans le fichier sc.ch ; ce fichier est exécuté dans le conteneur LUA

      |image54| 

      suivant les systèmes d'exploitation les modules sont enregistrés dans :

      - /usr/local/share/lua/5.4   ou
      - /usr/share/lua/5.4/luarocks

      |image55| 

.. admonition:: **/ct/<NOM CONTENEUR>/<COMMANDE>**   //'start','restart','stop' d'un conteneur      

   .. code-block::

      /ct/<NOM CONTENEUR>/<COMMANDE>

   |image73|   

   **réponse**: 
   - {
  "succes": true,
  "message": " \"docker-lua\" : \"stop\" ",
  "docker": "Conteneur docker-lua stop?t=10 avec succès."
}

1.Requêtes depuis Gladys Assistant
----------------------------------
.. IMPORTANT::

   l'url à utilser est **http://127.0.0.1:3004** ou **http://localhost:3004**

1.1  Ajout d'un module python, luarocks ou js
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
**lua**

|image56|

1.2	Exécution d'un script bash
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
|image22|

1.2.1 Téléversement du script bash
==================================
Ici on téléverse le script fabric.sh du § :ref:`1.2 Exécution du script python lancer par un svript bash`

|image32|

|image31|

1.2.2 Exécution du script
=========================

Exemple pour une notification Pushover:

.. admonition:: le script sh

   |image33|

**Créer une scène**

- *Choisir un déclencheur*

   |image24|

- *Indiquer la requête HTTP à effectuer*

   |image25|

- *Réponse du serveur* : la notification a été envoyée

   |image26|

.. IMPORTANT::

   La requête fonctionne mais elle ne peut être enregistrée dans l'état; pour éviter cette erreur :red:`[0][0].url" must be a valid uri`. il faut remplacer les espaces dans l'url par %20 'ceque font les navigateurs et ce que fait cetainement lors de l'essai Gladys)

   |image27|

*Infos de la console:*

|image39|

1.2.3 Résultat
==============
réception de la notification:

|image23|

1.3 Exécution d'un script lua
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
**Faire un /upload du fichier depuis le pc où il se trouve**  voir ce § :ref:`1.1.1 Téléversement du script bash`

|image47|

autre exemple : avec le script /opt/server-api/scripts/list_mod_vol.sh

|image53|

1.4 Exécution d'uu script python 
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
1.4.1 Autre exemple d'une notification Pushover
===============================================
|image41|

|image40|

1.4.2 Script python lancé par un script bash
============================================
Concerne une migration depuis domoticz ; enregistrement des valeurs de capteurs, dans une base de données mysql distante ; dz execute fabric.sh; qui lance fabfile.py;

- téléversement du script python

|image34|

|image36|

- téléversement du script python et du module connect.py(script local)

|image35|

|image37|

1.4.2.1 installation du module python fabric2
"""""""""""""""""""""""""""""""""""""""""""""
.. note::

   contrairement au fichiers, les modules peuvent être ajoutés depuis gladys car l'adreese web est connu par npm

|image38|

1.3.2.2 Exécution des scripts
"""""""""""""""""""""""""""""
Avant la migration domoticz envoyait au PC distant la température suivant ce format:

|image64| :red:`nom_de_la_table`#:green:`nom_du_champ_valeur`#:darkblue:`valeur`#:red:`datatime`

pour faire un essai, envoyons **/script/fabric.sh%20temp_cave#valeur#25#2026-12-27** dand un navigateur:

|image63|

L'enregistrement dans la base de données distante mySQL est effectué:

|image62|

1.4.2.3 les différents scripts py
"""""""""""""""""""""""""""""""""
connect.py FICHIER CONFIG

|image57|

fabfile.py DANS LE CONTENEUR PYTHON

|image59|

sqlite_mysql.py SUR LE SERVEUR DISTANT

|image60|

Le fichier log

|image61|

1.5 Exécution d'uu script nodejs
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
Ce script concerne une notification sur un téléviseur LG 

1.5.1 Installation du module "lgtv"
===================================
https://www.npmjs.com/package/lgtv

.. code-block::

   /add_module/js-lgtv

.. important::

   Dans ce module ancien le fichiers new1.js et index.js n'existe plus dans le référentiel,: les téléchager depuis https://github.com/mgrafr/lgtv_notifications
   
   Avec filezilla, ajouter index.js à lgtv

  |image66|

   ou avec la console:

   .. code-block::

      cd /opt/server-api/js/node_modules/lgtv
      wget https://raw.githubusercontent.com/mgrafr/lgtv_notifications/refs/heads/lgtv-notifications/index.js
      
    
1.5.2 Exécution du script de test
=================================
**new1.js** : le modifier suivant les besoins; le serveur js est du type "commonjs"

 |image68|

 .. code-block::

    /script/new1.js

Le téléviseur réclame une autorisation, la liaison est établie    

 |image69| 

 |image65| 

1.5.3 Création de la scène
==========================


1.6	Sauvegarde des Bases de données
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
.. note::

   pour récupérer la sauvegarde sur "téléchargements" d'un ordinateur, Gladys  ne peut être utilisé, seule la requête depuis un navigateur est possible (concerne l'option "web")

   voir ce § :ref:`0.2.1 Commandes`

Les sauvegardes depuis gladys sont enregistrées dans le serveur :

- avec l'option "data" -> dans /opt/server-api/data
- avec l'option "bd" -> dans /opt/server-api/public

  |image49|

  |image50|

1.7	Restauration des Bases de données
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
.. note::

   Comme pour les sauvegardes les restaurations ne peuvent être téléversées que depuis un navigateur où  elle ont été téléchargée ou sauvegardées;  voir ce § :ref:`0.2.1 Commandes`

|image44|




1.8  Scripts disponibles dans server-api
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
.. note::

   Ces scripts sont lancés avec /script/<SCRIPT>

-  list_mod_vol.py : liste des modules python dans server-api/scripts
-  list_modules.lua : liste des modules luarocks dans server-api/scripts/modules  
   
|image52|

1.9 Appel direct des serveurs py lua et js
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
.. IMPORTABT::

   ne concerbe que l'exécution des scripts; ces deniers doivent être téléversés sur le serveur si server-api est installé ou téléversés par filezilla dans : 
   
   - le répertoire "/opt/server-api/scripts" pour python
   - le répertoire "/opt/server-api/lua/scripts" pour lua
   - le répertoire "/opt/server-api/js/modules" pour js
   
1.9.1 LUA
=========

|image45|

1.9.2 Python-service
====================
.. warning::

   concerne piyhon; Si les scipts nécessitent des packages complémentaires, il faut les installer manuellement:

   - modifier requirements.txt
   - redémarrer le ct iython-service

|image74|

2.Installation suivant le besoin
--------------------------------
Résumé de l'installation à effectuer suivant les besoins

- télecharger "server-api" comme indiqué dans le § :ref:`0.1.1 installation docker indépendante de Gladys`
- supprimer les répertoires non utilisés
- modifier le fichier server-api-compose.yml et choisir l'image de docker.io ou de  ghcr.io
- lancer les serveurs avec la commande docker compose

2.1 Server-api + Python , JS ou les deux
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
- supprimer les répertoires "lua" et "js" de :darkblue:`server-api-compose.yml`
  
  .. code-block::

     services:
       api:
         image: ghcr.io/mgrafr/server-api:1.0.3
         # image: mgrafr/server-api:v9
         container_name: server-api
         ports:
           - "${PORT_WEB_SERVER_API:-3004}:3004"
         environment:
           - NODE_ENV=production
           - USER=root
         volumes:
           - /opt/server-api:/fastify
           - /var/run/docker.sock:/var/run/docker.sock
           - /var/gladysassistant:/var/gladysassistant
           - /data:/data
         restart: unless-stopped

       python-service:
         image: mgrafr/python-service:v4
     #   image: ghcr.io/mgrafr/python-service:1.0.4
         container_name: python-service
         ports:
           - "${PORT_WEB_PY_SERVICE}:5004"
         environment:
           - NODE_ENV=production
           - PYTHONUNBUFFERED=1
         volumes:
           - /opt/server-api/scripts:/opt/server-api/scripts
           - /opt/server-api/python-service/requirements.txt:/app/requirements.txt
           - python_packages:/opt/venv/lib/python3.12/site-packages # Garde les paquets en cache
         command: >
           sh -c "pip install --no-cache-dir --break-system-packages -r requirements.txt && \
           gunicorn app:app --bind 0.0.0.0:5004"
         restart: unless-stopped
     volumes:
       python_packages:

Avec la console:

.. code-block::

   cd /opt
   rm -R js && rm -R lua
   # télécharger l'app server-api avec git ou wget
   cd server-api
   nano server-api-compose.yml # modifier le fichier
   docker compose -f server-api-compose.yml up -d
   
2.2 Server-api + lua
^^^^^^^^^^^^^^^^^^^^
Comme ci-dessus mais en supprimant Python-service  et js

le fichier  :darkblue:`server-api-compose.yml`:

.. code-block::

     api: #service identique à ci-dessus 
     lua:
       image: mgrafr/docker-lua:v2  # Image avec Lua + Luarocks
       # image: ghcr.io/mgrafr/docker-lua:1.0.2
       container_name: docker-lua
       volumes:
         - /opt/server-api/lua/scripts:/app/scripts  # Montage des scripts locaux
         - lua_modules:/usr/local/share/lua/5.4 # Montage moudules luarocks 
       ports:
         - "${PORT_WEB_LUA}:5014"   # Expose le port 5104 du conteneur sur le port 5104 de l'hôte
   volumes:
     lua_modules:  # modules luarocks  

2.3 Server-api + js
^^^^^^^^^^^^^^^^^^^  
comme au § :ref:`2.1 Server-api + Python , JS ou les deux`; **il n'y a pas de volume nommé**

.. code-block::

   api: # ne pas modifier ce service
   js:
   #    image: mgrafr/docker-js:v1  # Image docker.io
       image: ghcr.io/mgrafr/docker-js:1.0.1
       container_name: docker-js
       volumes:
         - /opt/server-api/js:/app/  # Monte le dossier local dans modules
       ports:
         - "${PORT_WEB_JS}:5024"

2.4 server-api seul
^^^^^^^^^^^^^^^^^^^
2.4.1 avec Docker
=================
le fichier  :darkblue:`server-api-compose.yml`:

comme au § :ref:`2.1 Server-api + Python , JS ou les deux`; **il n'y a pas de volume nommé**, UNIQUEMENT LE SERVICE "api"

2.4.2 sans Docker, avec node
============================
- installer node: https://nodejs.org/en/download 
- installer server-api : voir le § :ref:`0.1.1 installation docker indépendante de Gladys`
- supprimer (non obligatoire) les repertoires Python-service, lua & js
- avec la console

.. code-block::

   cd /opt/server-api
   node index.js
   
2.5 Python-service seul
^^^^^^^^^^^^^^^^^^^^^^^
sans server-api
2.5.1 avec Docker
=================
- executer le docker-compose du référentiel 

.. code-block::

   docker compose -f docker-compose.yml up -d

2.5.2  sans Docker, avec node
=============================
python doit être installé: https://www.python.org/downloads/source/

les dépendances suivantes devront être installées:

- Flask, request, jsonify
- subprocess, os, flask_cors
- pour lancer le serveur: 

.. code-block::

   python app.py
   
2.6 Lua seul
^^^^^^^^^^^^
2.6.1 avec Docker
=================
- executer le lua-compose du référentiel 
- |image75|

.. code-block::

   docker compose -f lua-compose.yml up -d

 2.6.2  sans Docker, avec lua
=============================
lua doit être installé:https://www.lua.org/download.html 

les dépendances suivantes devront être installées:

-  liblua5.4-dev # suivant version de lua
-  luarocks, libssl-dev,
-  luafilesystem, http, lua-cjson 

.. code-block::

   lua5.4 app.py # suivant version de lua

2.7 Javascript seul
^^^^^^^^^^^^^^^^^^^
2.7.1 avec Docker
=================
- executer le docker-compose du référentiel 
- |image76|

.. code-block::

   docker compose -f docker-compose.yml up -d

2.7.2  sans Docker, avec node
==============================
- voir ce § pour installer node  :ref:`2.4.2 sans Docker, avec node`
- lancer le serveur

.. code-block::

   node server.js
   

.. |image10| image:: ../img/image10.webp
   :width: 600px
.. |image11| image:: ../img/image11.webp
   :width: 600px
.. |image12| image:: ../img/image12.webp
   :width: 700px
.. |image13| image:: ../img/image13.webp
   :width: 700px
.. |image14| image:: ../img/image14.webp
   :width: 400px
.. |image15| image:: ../img/image15.webp
   :width: 600px
.. |image16| image:: ../img/image16.webp
   :width: 500px
.. |image17| image:: ../img/image17.webp
   :width: 400px
.. |image18| image:: ../img/image18.webp
   :width: 500px
.. |image19| image:: ../img/image19.webp
   :width: 650px
.. |image20| image:: ../img/image20.webp
   :width: 500px
.. |image21| image:: ../img/image21.webp
   :width: 400px
.. |image22| image:: ../img/image22.webp
   :width: 700px
.. |image23| image:: ../img/image23.webp
   :width: 500px
.. |image24| image:: ../img/image24.webp
   :width: 700px
.. |image25| image:: ../img/image25.webp
   :width: 700px
.. |image26| image:: ../img/image26.webp
   :width: 700px
.. |image27| image:: ../img/image27.webp
   :width: 700px
.. |image28| image:: ../img/image28.webp
   :width: 400px
.. |image29| image:: ../img/image29.webp
   :width: 400px
.. |image30| image:: ../img/image30.webp
   :width: 300px
.. |image31| image:: ../img/image31.webp
   :width: 100px
.. |image32| image:: ../img/image32.webp
   :width: 420px
.. |image33| image:: ../img/image33.webp
   :width: 450px
.. |image34| image:: ../img/image34.webp
   :width: 600px
.. |image35| image:: ../img/image35.webp
   :width: 700px
.. |image36| image:: ../img/image36.webp
   :width: 700px
.. |image37| image:: ../img/image37.webp
   :width: 450px
.. |image38| image:: ../img/image38.webp
   :width: 700px
.. |image39| image:: ../img/image39.webp
   :width: 600px   
.. |image40| image:: ../img/image40.webp
   :width: 700px   
.. |image41| image:: ../img/image41.webp
   :width: 600px 
.. |image42| image:: ../img/image42.webp
   :width: 700px    
.. |image43| image:: ../img/image43.webp
   :width: 450px       
.. |image44| image:: ../img/image44.webp
   :width: 600px       
.. |image45| image:: ../img/image45.webp
   :width: 700px       
.. |image46| image:: ../img/image46.webp
   :width: 480px 
.. |image47| image:: ../img/image47.webp
   :width: 700px 
.. |image48| image:: ../img/image48.webp
   :width: 700px 
.. |image49| image:: ../img/image49.webp
   :width: 700px   
.. |image50| image:: ../img/image50.webp
   :width: 700px   
.. |image51| image:: ../img/image51.webp
   :width: 550px  
.. |image52| image:: ../img/image53.webp
   :width: 450px  
.. |image53| image:: ../img/image53.webp
   :width: 550px  
.. |image54| image:: ../img/image54.webp
   :width: 500px
.. |image55| image:: ../img/image55.webp
   :width: 700px    
.. |image56| image:: ../img/image56.webp
   :width: 700px 
.. |image57| image:: ../img/image57.webp
   :width: 400px    
.. |image59| image:: ../img/image59.webp
   :width: 700px 
.. |image60| image:: ../img/image60.webp
   :width: 700px 
.. |image61| image:: ../img/image61.webp
   :width: 700px    
.. |image62| image:: ../img/image62.webp
   :width: 650px    
.. |image63| image:: ../img/image63.webp
   :width: 700px      
.. |image64| image:: ../img/image64.webp
   :width: 150px    
.. |image65| image:: ../img/image65.webp
   :width: 600px    
.. |image66| image:: ../img/image66.webp
   :width: 500px    
.. |image67| image:: ../img/image67.webp
   :width: 450px       
.. |image68| image:: ../img/image68.webp
   :width: 580px  
.. |image69| image:: ../img/image69.webp
   :width: 580px   
.. |image70| image:: ../img/image70.webp
   :width: 370px  
.. |image71| image:: ../img/image71.webp
   :width: 580px     
.. |image72| image:: ../img/image72.webp
   :width: 650px   
.. |image73| image:: ../img/image73.webp
   :width: 400px   
.. |image74| image:: ../img/image74.webp
   :width: 700px  
.. |image75| image:: ../img/image75.webp
   :width: 500px  
.. |image76| image:: ../img/image76.webp
   :width: 550px  
