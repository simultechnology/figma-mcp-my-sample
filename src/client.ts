
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import dotenv from "dotenv";

dotenv.config();

async function run() {
    const transport = new StdioClientTransport({
        command: "ts-node",
        args: ["src/server.ts"],
    });

    const client = new Client(
        {
            name: "figma-mcp-client",
            version: "1.0.0",
        },
        {
            capabilities: {},
        }
    );

    try {
        await client.connect(transport);
        console.log("✅ MCP Client connected to Server");

        // リソースのリストを取得
        console.log("\n📦 Listing Resources...");
        const resources = await client.listResources();
        console.log(JSON.stringify(resources, null, 2));

        // ツールのリストを取得
        console.log("\n🛠️  Listing Tools...");
        const tools = await client.listTools();
        console.log(JSON.stringify(tools, null, 2));

        // ツールを実行 (Mock Mode)
        console.log("\n🚀 Calling Tool 'get_file_info' (Mock Mode)...");
        const result = await client.callTool({
            name: "get_file_info",
            arguments: {},
        });
        console.log("Result:", JSON.stringify(result, null, 2));

        // ここで実際にファイルキーを渡して実行することも可能
        /*
        const realResult = await client.callTool({
            name: "get_file_info",
            arguments: { file_key: "YOUR_FILE_KEY" }
        });
        */

    } catch (error) {
        console.error("Error:", error);
    }
}

run();
