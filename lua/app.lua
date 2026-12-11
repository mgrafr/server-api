-- app.lua - simple HTTP server using lua-http
local http_server = require("http.server")
local http_headers = require("http.headers")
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

    -- local body
    local body = assert(stream:get_body_as_string())
    if (body == nil) or (not body) then
    body = cjson.encode({ erreur="erreur_bodyy" })
    return
    end
    local data= cjson.decode(body)
    local fic='modules/'..data.file
    if path == "/" then
        response_headers:upsert("content-type", "text/plain")
        body = "Hello from Lua in Docker!"
    elseif path == "/health" then
        body = cjson.encode({ status = "ok", runtime = "Lua " .. _VERSION })
    elseif path == "/run" then
    -- Run the Lua script and capture its output
      local handle, err = io.popen("lua modules/main.lua", "r")
      if not handle then
        response_headers:upsert(":status", "500")
        body = cjson.encode({ error = "Failed to run script: " .. tostring(err) })
      else
        local result = handle:read("*a")  -- read all output
        handle:close()
        response_headers:upsert(":status", "200")
        body = cjson.encode({ output = result })
      end
    else
    response_headers:upsert(":status", "404")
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
