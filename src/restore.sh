#!/usr/binbash
## pour ssai
if [[ -n "$1" ]]; then
cp /opt/server-api/backups/bd_*.tar.gz  /opt/server-api/uploads/bd_*.tar.gz 
fi
# --------------------------------------------------------------------------
RESTORE_DIR="/opt/server-api/uploads"
fichier="/var/lib/gladysassistant/gladys-production.db"
if [ -f "$fichier" ]; then
    RESTORE_DATAS_GLADYS="/var/lib/gladysassistant"
else
   RESTORE_DATAS_GLADYS="/var/gladysassistant"
fi
echo "Gladys:$RESTORE_DATAS_GLADYS"
chmod -R 775 $RESTORE_DATAS_GLADYS
RESTORE_DB="gladys-production.db"
RESTORE_DIRDB="$RESTORE_DATAS_GLADYS/$RESTORE_DB"
RESTORE_DUCKDB="$RESTORE_DATAS_GLADYS/gladys-production.duckdb"
## TIMESTAMP=$(date +%Y%m%d_%H%M%S)
LOG_FILE="$RESTORE_DIR/restore.log"
#
cd $RESTORE_DIR
echo "[$(date)] Starting Docker restore" >> "$LOG_FILE"
# RESTAURATION
echo "[$(date)] exporting datas vers :"$RESTORE_DATAS_GLADYS >> "$LOG_FILE"
fich=` ls -got | grep \.gz$ | head -1 | awk '{print $7 }' ` 
tar -xzf $fich
# tar -xzf bd_*.tar.gz
if [ -f "$fich" ]; then
rm -R $fich
fi
# rm -R sql_*.tar.gz
chmod 777 "$RESTORE_DIR/$RESTORE_DB"
sqlite3 $RESTORE_DIRDB ".restore '$RESTORE_DIR/$RESTORE_DB'" 2>> "$LOG_FILE"
if [ $? -ne 0 ]; then
    echo "Erreur de dossier."
    exit 1   
fi
cp "${RESTORE_DIR}/gladys-production.duckdb" $RESTORE_DUCKDB  2>/dev/null || true
ls -ln
cp "${RESTORE_DIR}/gladys-production.duckdb.wal" "$RESTORE_DUCKDB.wal"  2>/dev/null || true

ls -ln $RESTORE_DATAS_GLADYS


