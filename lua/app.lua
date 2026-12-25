-- app.lua - simple HTTP server using lua-http
local http_server = require("http.server")
local http_headers = require("http.headers")
local http_request = require "http.request"
local cjson = require("cjson")

function file_exists(file)
  local f = io.open(file, "rb")
  if f then f:close() end
  return f ~= nil
end

local function handle_request(myserver, stream)
    local req_headers = stream:get_headers()
    local path = req_headers:get(":path")

    local response_headers = http_headers.new()
    response_headers:append(":status", "200")
    response_headers:append("content-type", "application/json")

    local body = ""

    if path == "/" then
        response_headers:upsert("content-type", "text/plain")
        body = "Hello from Lua in Docker!"

    elseif path == "/health" then
        body = cjson.encode({ status = "ok", runtime = "Lua " .. _VERSION })

    elseif path == "/run/" then
      -- response = requests.get('http://httpbin.org/get')
        -- On ne lit le body que sur cette route
        local req_body = stream:get_body_as_string()
        if not req_body or req_body == "" then
            response_headers:upsert(":status", "400")
            body = cjson.encode({ erreur = "Body vide" })
        else
            -- pcall évite que le serveur ne crashe si le JSON est mal formé
            local ok, data = pcall(cjson.decode, req_body)
            if not ok or type(data) ~= "table" or not data.file then
             
                response_headers:upsert(":status", "400")
                body = cjson.encode({ erreur = "JSON invalide ou champ 'file' manquant" })
            else
                local fic = "scripts/" .. data.file
                xx=file_exists(fic) 
if xx==nil then
   response_headers:upsert(":status", "400")
                body = cjson.encode({ erreur = "'file' pb" })
end
                -- Note : vous aviez mis en dur "modules/main.lua", remplacez par fic si besoin
                local handle, err = io.popen("lua5.4 " .. fic, "r")
                if not handle then
                    response_headers:upsert(":status", "500")
                    body = cjson.encode({ error = "Failed to run script: " .. tostring(err) })
                else
                    local result = handle:read("*a")
                    handle:close()
                    response_headers:upsert(":status", "200")
                    body = cjson.encode({ output = result })
                end
            end
        end

    else
        response_headers:upsert(":status", "404")
        response_headers:upsert("content-type", "text/plain")
        body = "Not Found"
    end

    stream:write_headers(response_headers, false)
    stream:write_body_from_string(body)
end

local port = tonumber(os.getenv("PORT")) or 5014
print("Starting Lua server on port " .. port)

local server = http_server.listen({
    host = "0.0.0.0",
    port = port,
    onstream = handle_request,
})

assert(server:listen())
assert(server:loop())
