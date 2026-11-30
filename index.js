require('dotenv').config();
const http = require('http'); 
const Fastify = require('fastify');
const fastify = Fastify({ logger: true });
const { exec } = require('child_process');
const path = require('path');
const fastifyStatic = require('@fastify/static');
const fastifyMultipart = require('@fastify/multipart')
// const { pipeline } = require('node:stream/promises')
const pump = require('pump')
//const { fileURLToPath } = require('url');
const HOST="0.0.0.0";
const PORT= process.env.PORT_SERVER_API || 3004;
const traps = require('@dnlup/fastify-traps')
const fs = require('fs')
const fsPromises = require('fs').promises;
const axios = require('axios');
const { spawn } = require('child_process');

// Register multipart plugin for file uploads
fastify.register(require('@fastify/multipart'));

fastify.register(require('@fastify/cors'), {
  origin: '*' //  affiner si besoin pour plus de securiteé
});
// POUR VERSION SEND FICHIER
// Enregistrement du plugin avec le dossier contenant vos fichiers publics
fastify.register(fastifyStatic, {
  root: '/opt/server-api/backups',
  prefix: '/opt/server-api/backups/', // Optionnel : préfixe pour vos URL (ex: /public/mon-fichier.pdf)
});

// Fonction utilitaire pour redémarrer le conteneur via le socket Docker (sans dépendance externe)
function restartContainer(containerName) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      socketPath: '/var/run/docker.sock',
      path: `/containers/${containerName}/restart?t=10`,
      method: 'POST'
    }, (res) => {
      // Docker renvoie un statut 204 (No Content) quand le redémarrage a réussi
      if (res.statusCode === 204) {
        resolve(`Conteneur ${containerName} redémarré avec succès.`);
      } else {
        reject(new Error(`Erreur Docker API : statut ${res.statusCode}`));
      }
    });

    req.on('error', (err) => reject(err));
    req.end();
  });
}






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
        var repertoire = 'uploads';
        break;
      case ".lua":
       var repertoire = 'lua/modules';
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
    if (lines.includes(moduleName)) {
      return { info: `Le module "${moduleName}" est déjà présent dans le fichier.` };
    }
    // Ajout propre (gère le cas où le fichier ne se termine pas par un saut de ligne)
    const prefix = content.length > 0 && !content.endsWith('\n') ? '\n' : '';
    await fsPromises.appendFile(uploadMod, `${prefix}${moduleName}\n`, 'utf8');

    // Redémarrage du conteneur via le socket Docker
    const restartStatus = await restartContainer('python-service');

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

fastify.get('/backup_bd', async (request, reply) => {
  try {
    // Use an absolute, validated path to avoid command injection
    const scriptPath = path.resolve('/opt/server-api/src/save.sh');

// Execute the script
    return await new Promise ((resolve, reject) => {
      exec(`sh "${scriptPath}"`, { timeout: 60_000 }, (error, stdout, stderr) => {
        if (error) {
          // Log and reject on error
          fastify.log.error(error);
          return reject(reply.code(500).send({ error: 'Backup failed', details: stderr || error.message }));
        }
       
      let nomFichier = fs.readFileSync('/opt/server-api/backups/sauvegarde.txt','utf8');
      nomFichier =nomFichier.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').replace(/[\u00A0\u202F\u2007]/g, ' ').trim()
      console.log("sauvegarde="+nomFichier);
// POUR VERSION SEND FICHIER
  // Optionnel : Forcer le navigateur à télécharger le fichier plutôt qu'à essayer de l'ouvrir
  reply.header('Content-Disposition', `attachment; filename="${nomFichier}"`);

  // Définir le bon type MIME pour une archive .tar.gz: gzip
  reply.type('application/x-tar');
  // --------------------------------------------------"-------------
  const filePath = "/opt/server-api/backups/"+nomFichier;
  reply.send(fs.createReadStream(filePath)); //pour gladys
 // ------------------------------------------------------------------
  // Envoyer le fichier (le chemin est relatif au dossier 'root' défini plus haut)
 // return reply.sendFile(nomFichier);
  //------------------------------------------------------------------
// reply.type('application/json);
 // reply.send({ lien: "curl.exe -F file=@C:\<Users\Downloads>\datas.tar.gz http://192.168.1.131:<PORT_SERVER-API>/upload" });
});
  });
  }
  catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: 'Unexpected server error' });
  }
});

fastify.get('/restore_bd', async (request, reply) => {
  try {
    // Use an absolute, validated path to avoid command injection
    const scriptPath = path.resolve('src/restore.sh');

// Execute the script
    return await new Promise ((resolve, reject) => {
      exec(`sh "${scriptPath}"`, { timeout: 60_000 }, (error, stdout, stderr) => {
        if (error) {
          // Log and reject on error
          fastify.log.error(error);
          return reject(reply.code(500).send({ error: 'Backup failed', details: stderr || error.message }));
        }
  reply.type('application/json');
  
 reply.send({ lien: "Bases de données sauvegardées" });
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
     /*if (!file || typeof file !== 'string') {
            reply.code(400);
            return { error: 'Paramètre "file" requis' };
        }*/
    const ext = path.extname(ar[0]);console.log("ext="+ext);
    switch (ext) {
      case ".js":
        const resp = await (node, { file } );
        return resp.data;
        break;
      case ".py":  
      case ".sh":
        const response = await axios.post('http://python-service:5004/run', { file } );
        return response.data;
        break;
      case ".lua": console.log("file="+file) ;
        const reponse = await axios.post('http://lua:5104/run', { file } , {
        headers: { 'Content-Type': 'application/json' }
        })
        .catch(error => console.error(error));
        return  reponse.data;    
        break;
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
