#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { StationManager } from "./StationManager.js";
import { TrainApiClient } from "./TrainApiClient.js";
import { ResponseFormatter } from "./ResponseFormatter.js";

/**
 * YHT Bilet MCP Server
 * MCP server for searching Turkish train (YHT) tickets
 */
class YhtBiletServer {
  private server: McpServer;
  private stationManager: StationManager;
  private apiClient: TrainApiClient;
  private formatter: ResponseFormatter;

  constructor() {
    // Load environment variables
    dotenv.config();

    // Initialize components
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const stationsPath = join(__dirname, "stations.json");

    this.stationManager = new StationManager(stationsPath);
    this.apiClient = new TrainApiClient(process.env.AUTH_TOKEN || "");
    this.formatter = new ResponseFormatter();

    // Create MCP server instance
    this.server = new McpServer({
      name: "yht-bilet-mcp",
      version: "1.0.0",
    });

    this.registerTools();
  }

  /**
   * Registers MCP tools
   */
  private registerTools(): void {
    this.server.registerTool(
      "search_train_ticket",
      {
        description:
          "Searches for Turkish train (YHT) tickets. Checks ticket availability based on departure/arrival stations, date, and passenger count.",
        inputSchema: {
          from: z.string().describe("Departure station name (e.g., Ankara)"),
          to: z.string().describe("Arrival station name (e.g., Eskişehir)"),
          date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .describe("Travel date (YYYY-MM-DD format, e.g., 2025-12-25)"),
          passengerCount: z
            .number()
            .min(1)
            .default(1)
            .describe("Number of passengers (default: 1)"),
          includeWheelchairSeats: z
            .boolean()
            .default(true)
            .describe("Include wheelchair accessible seats in results (default: true)"),
        },
      },
      async ({ from, to, date, passengerCount = 1, includeWheelchairSeats = true }) => {
        return this.handleSearchTrainTicket(from, to, date, passengerCount, includeWheelchairSeats);
      }
    );
  }

  /**
   * Handles train ticket search request
   */
  private async handleSearchTrainTicket(
    from: string,
    to: string,
    date: string,
    passengerCount: number,
    includeWheelchairSeats: boolean
  ) {
    try {
      // Find stations
      const fromStation = this.stationManager.findStationByName(from);
      const toStation = this.stationManager.findStationByName(to);

      if (!fromStation) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Departure station "${from}" not found. Please use a station name defined in stations.json.`,
            },
          ],
        };
      }

      if (!toStation) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Arrival station "${to}" not found. Please use a station name defined in stations.json.`,
            },
          ],
        };
      }

      // Search for tickets
      const response = await this.apiClient.searchTrainAvailability(
        fromStation,
        toStation,
        date,
        passengerCount
      );

      // Format response
      const result = this.formatter.formatTrainAvailabilityResponse(
        response,
        fromStation,
        toStation,
        date,
        passengerCount,
        includeWheelchairSeats
      );

      return {
        content: [
          {
            type: "text" as const,
            text: result,
          },
        ],
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [
          {
            type: "text" as const,
            text: `Error: ${errorMessage}`,
          },
        ],
      };
    }
  }

  /**
   * Starts the server
   */
  public async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("YHT Bilet MCP Server started");
  }
}

/**
 * Main function - Starts the server
 */
async function main() {
  try {
    const server = new YhtBiletServer();
    await server.start();
  } catch (error) {
    console.error("Server error:", error);
    process.exit(1);
  }
}

main();
