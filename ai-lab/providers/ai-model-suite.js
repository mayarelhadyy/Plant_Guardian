import { RecommendationEngine } from "../engines/recommendation-engine.js";
import { PredictionEngine } from "../engines/prediction-engine.js";
import { AnalyticsEngine } from "../engines/analytics-engine.js";

/**
 * Stable orchestration layer between the UI and the intelligence engines.
 * Future providers can implement the same public methods without changing UI code.
 */
export class AIModelSuite {
  constructor({ recommendationModel, predictionModel, optimizationModel } = {}) {
    this.recommendationModel = recommendationModel || new RecommendationEngine();
    this.predictionModel = predictionModel || new PredictionEngine();
    this.optimizationModel = optimizationModel || new AnalyticsEngine();
    this.models = Object.freeze([
      "Plant Intelligence Model",
      "Moisture Forecast Model",
      "Water Optimization Model"
    ]);
  }

  recommend(input) {
    return this.recommendationModel.generate(input);
  }

  prepareHistory(history, currentMoisture, threshold) {
    return this.predictionModel.prepareHistory(history, currentMoisture, threshold);
  }

  predict(history, threshold, currentMoisture) {
    return this.predictionModel.calculate(history, threshold, currentMoisture);
  }

  analyze(history, sessions, options) {
    return this.optimizationModel.calculate(history, sessions, options);
  }
}
