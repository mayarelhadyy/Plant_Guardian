import { RuleEngine } from "./rule-engine.js";
import { formatInterval } from "../core/utils.js";

export class RecommendationEngine {
  constructor(ruleEngine = new RuleEngine()) {
    this.ruleEngine = ruleEngine;
  }

  generate(input) {
    const result = this.ruleEngine.evaluate(input);
    const { plant, soil, environment, potSize, plantAge } = input;
    const summary = `${plant.name} in ${soil.name.toLowerCase()} soil is best managed around a ${result.threshold}% trigger with a ${result.durationSeconds}-second pump run. ${formatInterval(result.intervalHours)} is the estimated review interval under the selected ${environment} conditions.`;
    return Object.freeze({
      ...result,
      summary,
      context: Object.freeze({
        plant: plant.name,
        soil: soil.name,
        environment,
        potSize,
        plantAge
      })
    });
  }
}
