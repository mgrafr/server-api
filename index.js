//
const http = require('http'); 
const Fastify = require('fastify');
const fastify = Fastify({ logger: true });
const { exec } = require('child_process');
const { execFile } = require('child_process');
const path = require('path');
const fastifyStatic = require('@fastify/static');
const fastifyMultipart = require('@fastify/multipart')
// const { pipeline } = require('node:stream/promises')
const pump = require('pump')
const HOST="0.0.0.0";
const PORT= 3004;
const traps = require('@dnlup/fastify-traps')
const fs = require('fs')
const fsPromises = require('fs').promises;
const { readFile, writeFile } = require('fs/promises');
const axios = require('axios');
const { spawn } = require('child_process');
const list_name = ['server-api', 'python-service', 'lua','js']; 

// Register multipart plugin for file uploads
fastify.register(require('@fastify/multipart'));

fastify.register(require('@fastify/cors'), {
  origin: '*' //  affiner si besoin pour plus de securiteé
});
// POUR VERSION SEND FICHIER
// Enregistrement du plugin avec le dossier contenant vos fichiers publics

fastify.register(fastifyStatic, {
  root: path.join(__dirname, 'public'),
  prefix: '/public/', // optional: default '/'
  });


fastify.register(fastifyStatic, {
  //root: '/opt/server-api/backups',
  root: path.join(__dirname, 'backups'),
  //prefix: '/opt/server-api/backups',
  decorateReply: false // the reply decorator has been added by the first plugin registration
});

function isURL(str) {
     var urlRegex = '^(?!mailto:)(?:(?:http|https|ftp)://)(?:\\S+(?::\\S*)?@)?(?:(?:(?:[1-9]\\d?|1\\d\\d|2[01]\\d|22[0-3])(?:\\.(?:1?\\d{1,2}|2[0-4]\\d|25[0-5])){2}(?:\\.(?:[0-9]\\d?|1\\d\\d|2[0-4]\\d|25[0-4]))|(?:(?:[a-z\\u00a1-\\uffff0-9]+-?)*[a-z\\u00a1-\\uffff0-9]+)(?:\\.(?:[a-z\\u00a1-\\uffff0-9]+-?)*[a-z\\u00a1-\\uffff0-9]+)*(?:\\.(?:[a-z\\u00a1-\\uffff]{2,})))|localhost)(?::\\d{2,5})?(?:(/|\\?|#)[^\\s]*)?$';
     var url = new RegExp(urlRegex, 'i');
     return  url.test(str);
}

function postContainer(containerName,sours) {
  switch (sours) {
      case "start":
        fonct = "start";
      break;
      case "restart":
        fonct = "restart?t=10";
      break;
      case "stop":
        fonct = "stop?t=10";
      break;
      default:
        reject(new Error(`Action non supportée : ${sours}`));
    }
    console.log("fonc="+fonct);
  return new Promise((resolve, reject) => {
    const req = http.request({
      socketPath: '/var/run/docker.sock',
      path: `/containers/${containerName}/${fonct}`,
      method: 'POST'
    }, (res) => {
      // Docker renvoie un statut 204 (No Content) quand le redémarrage a réussi
      if (res.statusCode === 204) {
        resolve(`Conteneur ${containerName} ${fonct} avec succès.`);
      } else if (res.statusCode === 404) {
        resolve(`Aucun conteneur de ce nom : ${containerName} .`);
      } else if (res.statusCode === 304) {
        resolve(`Conteneur ${containerName} déjà ${fonct}.`);
      }
       else {
        reject(new Error(`Erreur Docker API : statut ${res.statusCode}`));
      }
    });

    req.on('error', (err) => reject(err));
    req.end();
    
  });
}

function createInstContainer(containerId,script_cmd,sys) {
console.log("containerId="+containerId+" script_cmd="+script_cmd);
    return new Promise((resolve, reject) => {
    let data = '';
       const payload = JSON.stringify({ //Cmd, AttachStdout, AttachStderr, and Tty belong in the JSON body.
      AttachStdout: true,
      AttachStderr: true,
      Tty: false, //Tty : false sauf si vous avez d un terminal. Avec Tty : true, Docker renvoie un flux terminal brut et stdout/stderr sont combinés.
      Cmd: [sys, script_cmd]
    });
    // http.request() options should contain HTTP transport settings such as socketPath, path, method, and headers.
    const req = http.request(
      {
        socketPath: "/var/run/docker.sock",
        path: `/containers/${containerId}/exec`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload)
        }
      },  (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {body += chunk;});
        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(
              new Error(`Docker create exec failed: ${res.statusCode} ${body}`)
            );
          }
          let result;
          try {
            result = JSON.parse(body);
          } catch {
            return reject(new Error(`Invalid Docker response: ${body}`));
          }
console.log("result.Id="+result.Id);
          startExec(result.Id)
            .then(resolve)
            .catch(reject);
        });
      }
    );
// req.write(...) et req.end() sont nécessaires ; sinon, la requête pourrait ne jamais être envoyée.
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}
 function startExec(execId) {console.log("eid"+execId);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath: "/var/run/docker.sock",
        path: `/exec/${execId}/start`,
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      },
      (res) => {
        let output = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {output += chunk;});
        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(
              new Error(`Docker start exec failed: ${res.statusCode} ${output}`)
            );
          }
          resolve(output);
        });
      }
    );
    req.on("error", reject);
    req.write(
      JSON.stringify({
        Detach: false,
        Tty: false
      })
    );
    req.end();
  });
}


fastify.get('/ct/:ctName/:ctCommand', async (request, reply) => {
    const {ctName ,ctCommand} = request.params;
    const list_command = ['start', 'restart', 'stop']; 
    
  if (!list_name.includes(ctName)) {
    return reply.code(400).send({ erreur: 'Nom de conteneur invalide.' });
  }
  if (!list_command.includes(ctCommand)) {
      return reply.code(400).send({ erreur: 'Commande invalide.' });
  }
   const ctPost = await postContainer(ctName,ctCommand);
 return {
      succes: true,
      message: ` "${ctName}" : "${ctCommand}" `,
      docker:ctPost
    };
});



fastify.post('/upload_file', async function (req, reply) {
  // return the first file submitted, regardless the field name
  const data = await req.file()
  // data.file // stream
  // data.fields // other parsed parts
  // data.fieldname
  // data.filename
  // data.encoding
  // data.mimetype
  // nous devons consommer le fichier
  // nous utilisons pump pour gérer correctement les flux et attendre la fin du tuyau
   const ext = path.extname(data.filename);

switch (ext) {
      case ".db":
      case ".duckdb":
      case ".gz":
        var repertoire = 'uploads';
        break;
      case ".lua":
       var repertoire = 'lua/scripts';
        break;  
      case ".js":
       var repertoire = 'js/modules';
        break;    
      default:
        var repertoire = 'scripts';
    }

   const uploadPath = path.join(process.cwd(), repertoire, data.filename)
      const writeStream = fs.createWriteStream(uploadPath, { 
    mode: 0o775, // Octal notation for permissions
    flags: 'w'   // 'w' means write (overwrite if exists) 
   })
  try {
  await pump(data.file, writeStream)
  return { 
      message: 'Fichier enregistré avec succès',
      filename: data.filename 
   }
  } catch (err) {
    // En cas d'erreur, Fastify gère la fermeture des flux atomatiquement si configuré, 
    // mais il est safe de renvoyer une erreur 500
    fastify.log.error(err)
    return reply.code(500).send({ error: "Erreur lors de l'enregistrement du fichier" })
  }    
})

fastify.get('/upload', async (request, reply) => {
  reply.type('text/html').send(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Upload de fichier</title>
    </head>
    <body>
      <h1>Choisir un fichier à téléverser</h1>
      <form action="/upload_file" method="post" enctype="multipart/form-data">
        <input type="file" name="myfile" required>
        <button type="submit">Envoyer</button>
      </form>
    </body>
    </html>
  `);
});



// Échappe les caractères spéciaux HTML dans le nom affiché
const echapperHtml = texte =>
  texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

fastify.get('/telecharger/:name', async (request, reply) => {
  const safeName = path.basename(request.params.name); // bloque la traversée de dossier
  const filePath = path.join(process.cwd(), 'public', safeName);

  if (!fs.existsSync(filePath)) {
    return reply.code(404).send({ error: 'Fichier introuvable' });
  }

  const stream = fs.createReadStream(filePath);

  return reply
    .header('Content-Disposition', `attachment; filename="${safeName}"`)
    .header('Content-Type', 'application/octet-stream')
    .send(stream);
});


fastify.get('/load_db', async (request, reply) => {
  const dossierCible = path.resolve(__dirname, 'public');
   try {
  
    // withFileTypes permet d'ignorer les sous-dossiers
    const entrees =  fs.readdirSync(dossierCible, { withFileTypes: true } );
    const fichiers = entrees.filter(entree => entree.isFile());

   const listeHtml = fichiers
      .map(
        fichier =>
          `<li><a href="telecharger/${encodeURIComponent(fichier.name)}">${echapperHtml(fichier.name)}</a></li>`
      )
      .join('');

    reply.type('text/html').send(`
      <!DOCTYPE html>
      <html lang="fr">
      <head><meta charset="UTF-8"><title>Téléchargements</title></head>
      <body>
        <h1>Fichiers disponibles</h1>
        <ul>${listeHtml}</ul>
      </body>
      </html>
    `);
  } catch (err) {
    return reply.code(500).send('Erreur lors de la lecture du dossier.');
  }
});


fastify.get('/add_module/:type/:module', async (request, reply) => {
  const module = request.params.module?.trim();
   const type = request.params.type?.trim();
  //const { type, module } = request.params;
  try {
   if (type  == "js") { var contenu = `#!/usr/bin/bash\nnpm install --save ${ module } `; var dir="modules";}
  else if (type  == "lua") {var contenu = `#!/usr/bin/bash\nluarocks --lua-version=5.4 install ${ module } `;var dir="scripts";}
  else return {message: `les modules doivent être js-<NOM> ou lua-<NOM>`};
  fs.writeFileSync(type+'/'+dir+'/sc.sh', contenu, { 
    mode: 0o775, 
    flags: 'w'  
   });
} catch (err) {
  console.error(err);
}console.log('type='+{ type });
 switch (type) {
      case "js":
      var cId = 'docker-js';var sys="/bin/sh";
      break;
      case "js":
      var cId = 'docker-lua';var sys="bash";
      break;
      default:
      break;
 }
  console.log("ct="+cId);
 // Chemin vers le script à lire
 const scriptSh = dir+'/sc.sh';
 const conteneurId = cId;
 const rep =  await createInstContainer(conteneurId,scriptSh,sys) 
.then((output) => {
    console.log(output);
  })
  .catch(console.error);
  return {
      succes: true,
      message: `Ajout script ${scriptSh} à CMD.`,
      docker: rep
    };
});




/*fastify.get('/add_mod_js', async (request, reply) => {
  const url = request.query.url.trim();
  const name = request.query.name?.trim();
 if (!url || !isURL(url)) {
     return reply.code(400).send({ erreur: 'URL invalide.' });
  }
 if (!name) { return reply.code(400).send({ erreur: 'nom absent.' }); }
 // Chemin vers le répertoire js/node_modules
  const uploadModjs = path.join(process.cwd(), 'js', 'node_modules', name)
  console.log("url="+url+" uploadModjs="+uploadModjs);
  try {
    console.log(`Download ${url} ...`)
    await exec(`mkdir -p ${uploadModjs} && git clone  ${url} ${uploadModjs} `);
    console.log(`${url} added successfully!`)
  } catch (error) {console.error(error);}
  
  async function lirecrireJson() {
  const raw = await readFile(`${uploadModjs}/package.json`, 'utf8'); // 'utf8' pour obtenir une chaîne
  let data = JSON.parse(raw);console.log(data);
  console.log(data.name, data.version);
  const raw1 = await readFile(`js/package.json`, 'utf8');
  let mod = JSON.parse(raw1);
  // Ajoute ou remplace la dépendance
  let res = data.name;let res1 = data.version;
  // Crée dependencies si elle n'existe pas
  mod.dependencies ??= {};  
  if (!mod.dependencies.lgtv) {
  mod.dependencies[res] = `^${res1}`;
}
  await writeFile("js/package.json",JSON.stringify(mod, null, 2) + "\n","utf8"); 
  }
  lirecrireJson().catch(err => {
  console.error('Erreur lecture JSON :', err);
 });
   return {
      succes: true,
      message: `Module "${url}" ajouté avec succès.`,
      }
 });
*/

fastify.get('/add_mod_py/:texte', async (request, reply) => {
  // Validation de sécurité : empêche l'injection de commandes ou de caractères invalides
  const moduleName = request.params.texte?.trim();
  if (!moduleName || !/^[a-zA-Z0-9._-]+([=<>!~]+[a-zA-Z0-9.*]+)?$/.test(moduleName)) {
    return reply.code(400).send({ erreur: 'Nom de module Python invalide.' });
  }
  // Chemin vers le fichier requirements.txt
  const uploadMod = path.join(process.cwd(), 'python-service', 'requirements.txt');
  try {
    const content = await fsPromises.readFile(uploadMod, 'utf8');
    // Vérification ligne par ligne (évite de bloquer "requests" si "requests-oauthlib" est déjà présent)
    const lines = content.split(/\r?\n/).map(line => line.trim());
    if (lines.includes(moduleName)===true) {
      return { info: `Le module "${moduleName}" est déjà présent dans le fichier.` };
    }
    // Ajout propre (gère le cas où le fichier ne se termine pas par un saut de ligne)
    const prefix = content.length > 0 && !content.endsWith('\n') ? '\n' : '';
    await fsPromises.appendFile(uploadMod, `${prefix}${moduleName}\n`, 'utf8');

    // Redémarrage du conteneur via le socket Docker
    const restartStatus = await postContainer('python-service','restart');

    return {
      succes: true,
      message: `Module "${moduleName}" ajouté avec succès.`,
      docker: restartStatus
    };
  } catch (err) {
    request.log.error(err);
    return reply.code(500).send({ erreur: 'Erreur lors de la mise à jour ou du redémarrage.', details: err.message });
  }
});

   
fastify.get('/', function (request, reply) {
  reply
    .code(200)
    .send({ statut:"OK" })
})


fastify.get('/add_mod_lua/:module', async (request, reply) => {
   const modName = request.params.module?.trim();
 
const contenu = `#!/usr/bin/bash\nluarocks --lua-version=5.4 install ${ modName } `;
try {
  fs.writeFileSync('lua/scripts/sc.sh', contenu, { 
    mode: 0o775, 
    flags: 'w'  
   });
} catch (err) {
  console.error(err);
}
 // Chemin vers le script à lire
 const scriptSh = 'scripts/sc.sh';
 //const scriptSh = path.join(process.cwd(), 'scripts', 'sc.sh');  
     const containerId = 'docker-lua'; 
const rep =  await createInstContainer(containerId,scriptSh,"bash") 
.then((output) => {
    console.log(output);
  })
  .catch(console.error);
  return {
      succes: true,
      message: `Ajout script ${scriptSh} à CMD.`,
      docker: rep
    };
});

   

fastify.get('/backup/:ind', async (request, reply) => {
 const ind = request.params.ind?.trim();
    const list_ind = ['web', 'data', 'bd']; 
  if (!list_ind.includes(ind)) {
    return reply.code(400).send({ erreur: 'Lieu de sauvegarde invalide.' });
  } 
    try {
    // Use an absolute, validated path to avoid command injection
    const scriptPath = path.join(process.cwd(), 'src', 'save.sh');
    //const scriptPath = path.resolve('/opt/server-api/src/save.sh');
// Execute the script
    return await new Promise ((resolve, reject) => {
      exec(`sh "${scriptPath}"`, { timeout: 60_000 }, (error, stdout, stderr) => {
        if (error) {
          // Log and reject on error
          fastify.log.error(error);
          return reject(reply.code(500).send({ error: 'Backup failed', details: stderr || error.message }));
        }
      console.log(`ind: ${ind}`);
      let nomFichier = fs.readFileSync('backups/sauvegarde.txt','utf8');
      //let nomFichier = fs.readFileSync('/opt/server-api/backups/sauvegarde.txt','utf8');
      nomFichier=nomFichier.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').replace(/[\u00A0\u202F\u2007]/g, ' ').trim()
     console.log("sauvegarde="+nomFichier);
     if (ind === 'web') {  
  // POUR VERSION SEND FICHIER
  // Optionnel : Forcer le navigateur à télécharger le fichier plutôt qu'à essayer de l'ouvrir
  reply.header('Content-Disposition', `attachment; filename="${nomFichier}"`);
  // Définir le bon type MIME pour une archive .tar.gz: gzip
  reply.type('application/x-tar');
  // --------------------------------------------------"-------------
  const filePath = "backups/"+nomFichier;
  //const filePath = "/opt/server-api/backups/"+nomFichier;
  reply.send(fs.createReadStream(filePath)); 
   }
  // sans l'option précédente-----------------------------------------------------
  // Envoyer le fichier (le chemin est relatif au dossier 'root' défini plus haut)
  //return reply.sendFile(nomFichier);
   else if (ind === 'data')   {  const fileData = "backups/"+nomFichier;
        exec('rm /data/bd_* && cp ' + fileData + '  /data/'+nomFichier, (err, output, stderr) => {
        if (err) {
          // Log and reject on error
          fastify.log.error(error);
          return;
        }
       console.log("Output: \n", output) }) ;
    reply.type('application/json');
    reply.send( { Fichier : `"${nomFichier}" envoyé avec succès dans data` } );
  }
  //------------------------------------------------------------------
   else if (ind === 'bd')   { const fileServ = "backups/"+nomFichier;
  //else if (ind === 'bd')   { const fileServ = "/opt/server-api/backups/"+nomFichier;
     const res = "sql" + nomFichier.slice(2);
    console.log('res='+res);
       exec('cp '+ fileServ + ' public/' + res , (err, output, stderr) => {
        //exec('cp '+fileServ+' /opt/server-api/public/'+res , (err, output, stderr) => {
        if (err) {
          // Log and reject on error
          fastify.log.error(error);
          return;
        };
    reply.type('application/json');
    reply.send({ lien_de_téléchargement : "http://192.168.1.131:3004/load_db" });
  });
    };
      });
  });
}catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: 'Unexpected server error' });
  }
});

fastify.get('/restore/:ind', async (request, reply) => {
   const ind = request.params.ind?.trim();
    const list_ind = ['web', 'data', 'bd']; 
  if (!list_ind.includes(ind)) {
    return reply.code(400).send({ erreur: 'Lieu de restauration invalide.' });
  }
    try { 
    // Use an absolute, validated path to avoid command injection
    const scriptPath = path.join(process.cwd(), 'src', 'restore.sh');
    //const scriptPath = path.resolve('/opt/server-api/src/restore.sh');
     // Execute the script
    return await new Promise ((resolve, reject) => {
      exec(`sh ${scriptPath} ${ind}` , { timeout: 60_000 }, (error, stdout, stderr) => {
        if (error) {
          // Log and reject on error
          fastify.log.error(error);
          return reject(reply.code(500).send({ error: 'Restore failed', details: stderr || error.message }));
        }
        else {  reply.type('application/json');  
                reply.send({ lien: "Bases de données récupérées" });}
});
  });
  }
  catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: 'Unexpected server error' });
  }
});
fastify.get('/script/:file', async (request, reply) => {
  try {
    const { file } = request.params;
     const ar = file.split(' ');
     if (!file || typeof file !== 'string') {
            reply.code(400);
            return { error: 'Paramètre "file" requis' };
        }
    const ext = path.extname(ar[0]);console.log("ext="+ext);
    switch (ext) {
      case ".js": console.log("file="+file) ;
       /////const scriptPath = path.resolve('/opt/server-api/scripts/test.js');
      // Chemin vers le script à lire
       const scriptJS = 'modules/'+file;
      
      //const scriptPath = path.join('/opt/server-api/js/modules/',  file );
const containerId = 'docker-js'; 
const rep =  await createInstContainer(containerId,scriptJS,"node") 
.then((output) => {
    console.log(output);
  })
  .catch(console.error);
  return {
      succes: true,
      message: `Ajout script ${scriptJS} à CMD.`,
      docker: rep
    };
      break;
      case ".py":  
      case ".sh":
        const response = await axios.post('http://python-service:5004/run', { file } );
         if (file=="list_files_vol.sh") {return response.data.valeur}
         else {
          return response.data;}
        
        break;
      case ".lua": console.log("file="+file) ;
       const data = {"file": file.toString()};
       console.log(JSON.stringify(data)); 
       const reponse = await axios.post('http://lua:5014/run/', data )
        .catch(error => console.error(error));
        if (file=="list_modules.lua") {return reponse.data.output}
        else {
          return reponse.data;}
        break;
      default:
      message = "Invalid extension fichier.";
    }
   } catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: 'Failed to run script', details: err.message });
  }
});


fastify.register(traps, {
  timeout: 5000 // wait 5 second before forcing exiting
})
fastify.get('/stop', (request, reply) => {
  reply.send({ ok: true })
})
const start = async () => {
  try {
    await fastify.listen({ host: HOST, port: PORT });
    console.log('Fastify file upload server running on http://localhost:3004');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
