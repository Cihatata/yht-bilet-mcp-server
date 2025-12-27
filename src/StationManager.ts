import { readFileSync } from "fs";
import { join } from "path";
import type { Station } from "./types.js";

/**
 * Manages station data operations
 */
export class StationManager {
  private stations: Station[];

  constructor(stationsPath: string) {
    this.stations = this.loadStations(stationsPath);
  }

  /**
   * Loads station data from stations.json file
   */
  private loadStations(path: string): Station[] {
    try {
      const data = readFileSync(path, "utf-8");
      return JSON.parse(data);
    } catch (error) {
      throw new Error(
        `Failed to load stations file: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Finds a station by name
   * @param name - Station name (case-insensitive)
   * @returns Found station or undefined
   */
  public findStationByName(name: string): Station | undefined {
    return this.stations.find(
      (station) => station.name.toLowerCase() === name.toLowerCase()
    );
  }

  /**
   * Returns all stations
   */
  public getAllStations(): Station[] {
    return [...this.stations];
  }

  /**
   * Returns the number of stations
   */
  public getStationCount(): number {
    return this.stations.length;
  }
}

