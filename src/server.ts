
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListResourcesRequestSchema,
    ListToolsRequestSchema,
    ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const FIGMA_ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN;

// モックデータ (トークンがない場合に使用)
const MOCK_FILE_DATA = {
    document: {
        id: "0:0",
        name: "Mock Design File",
        type: "DOCUMENT",
        children: [
            {
                id: "1:1",
                name: "Login Screen",
                type: "FRAME",
                children: [
                    {
                        id: "1:2",
                        name: "Username Input",
                        type: "TEXT",
                        characters: "Enter username",
                    },
                    {
                        id: "1:3",
                        name: "Submit Button",
                        type: "RECTANGLE",
                        fills: [{ type: "SOLID", color: { r: 0, g: 0.5, b: 1 } }],
                    },
                ],
            },
        ],
    },
};

const server = new Server(
    {
        name: "figma-mcp-server",
        version: "1.0.0",
    },
    {
        capabilities: {
            resources: {},
            tools: {},
        },
    }
);

// リソースのリストを返す
server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
        resources: [
            {
                uri: "figma://mock-file/design.json",
                name: "Mock Design JSON",
                mimeType: "application/json",
                description: "A mock Figma design file for demonstration",
            },
        ],
    };
});

// リソースの読み込みを処理
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const uri = request.params.uri;

    if (uri === "figma://mock-file/design.json") {
        return {
            contents: [
                {
                    uri: uri,
                    mimeType: "application/json",
                    text: JSON.stringify(MOCK_FILE_DATA, null, 2),
                },
            ],
        };
    }

    // 実際のFigma API呼び出し (実装例としてfile_keyをURIから抽出すると想定)
    if (uri.startsWith("figma://file/")) {
        if (!FIGMA_ACCESS_TOKEN) {
            throw new Error("Figma Access Token not found. Please set FIGMA_ACCESS_TOKEN in .env");
        }
        const fileKey = uri.split("figma://file/")[1];
        try {
            const response = await axios.get(`https://api.figma.com/v1/files/${fileKey}`, {
                headers: { "X-Figma-Token": FIGMA_ACCESS_TOKEN },
            });
            return {
                contents: [
                    {
                        uri: uri,
                        mimeType: "application/json",
                        text: JSON.stringify(response.data, null, 2),
                    },
                ],
            };
        } catch (error: any) {
            throw new Error(`Figma API Error: ${error.message}`);
        }
    }

    throw new Error("Resource not found");
});

// ツールのリストを返す
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_file_info",
                description: "Get information about a Figma file (Real API or Mock)",
                inputSchema: {
                    type: "object",
                    properties: {
                        file_key: {
                            type: "string",
                            description: "The file key of the Figma file (optional in mock mode)",
                        },
                    },
                },
            },
        ],
    };
});

// ツールの実行を処理
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "get_file_info") {
        const fileKey = (request.params.arguments as any)?.file_key;

        if (!fileKey || !FIGMA_ACCESS_TOKEN) {
            return {
                content: [
                    {
                        type: "text",
                        text: `[MOCK MODE] Returning mock data. Set FIGMA_ACCESS_TOKEN to use real API.\n\n${JSON.stringify(
                            MOCK_FILE_DATA,
                            null,
                            2
                        )}`,
                    },
                ],
            };
        }

        try {
            const response = await axios.get(`https://api.figma.com/v1/files/${fileKey}`, {
                headers: { "X-Figma-Token": FIGMA_ACCESS_TOKEN },
            });
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(response.data, null, 2),
                    },
                ],
            };
        } catch (error: any) {
            return {
                content: [
                    {
                        type: "text",
                        text: `Error fetching Figma file: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    }

    throw new Error("Tool not found");
});

async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Figma MCP Server running on stdio");
}

run().catch((error) => {
    console.error("Server error:", error);
    process.exit(1);
});
