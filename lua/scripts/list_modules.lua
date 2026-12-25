local lfs = require("lfs")

-- Function to list files in a directory
local function list_directory(path);
    -- Validate input
    if type(path) ~= "string" or path == "" then
        error("Invalid path: must be a non-empty string")
    end

    -- Check if directory exists
    local attr, err = lfs.attributes(path)
    if not attr then
        error("Cannot access directory: " .. (err or "unknown error"))
    end
    if attr.mode ~= "directory" then
        error("Path is not a directory")
    end

    print("Listing files in: " .. path)
    -- Iterate over directory entries
    for file in lfs.dir(path) do
        -- Skip '.' and '..'
        if file ~= "." and file ~= ".." then
            print(file)
        end
    end
end

-- Example usage
local ok, err = pcall(function()
    -- Change "." to any directory path you want
    list_directory("/usr/share/lua/5.4/luarocks")
end)

if not ok then
    print("Error: " .. err)
end