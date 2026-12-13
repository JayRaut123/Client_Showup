import React from "react";

const NUTRITION_METRICS = [
  { key: "calories", label: "Calories", unit: "kcal", featured: true },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbohydrates", label: "Carbohydrates", unit: "g" },
  { key: "fat", label: "Total Fat", unit: "g" },
  { key: "fibre", label: "Dietary Fibre", unit: "g" },
  { key: "sugar", label: "Sugar", unit: "g" },
  { key: "sodium", label: "Sodium", unit: "mg" },
];

export default function NutritionPanel({ item }) {
  if (!item) return null;

  const nutrition = item.nutrition;
  const hasNutrition =
    nutrition &&
    typeof nutrition === "object" &&
    NUTRITION_METRICS.some((metric) => Number.isFinite(nutrition[metric.key]));

  const featuredMetric = NUTRITION_METRICS[0];
  const macroMetrics = NUTRITION_METRICS.slice(1);

  return (
    <section
      className="nutrition-panel"
      aria-label={`Nutritional information for ${item.name}`}
      aria-live="polite"
    >
      <div className="nutrition-header">
        <div className="nutrition-title-group">
          <p className="section-eyebrow">NUTRITIONAL INFORMATION</p>
          <p className="nutrition-dish-title">{item.name}</p>
        </div>
        <span className="nutrition-serving-pill">
          {item.servingSize || "Per serving"}
        </span>
      </div>

      {!hasNutrition ? (
        <p className="nutrition-unavailable">
          Estimated nutritional details are currently unavailable for this dish.
        </p>
      ) : (
        <div key={item.id} className="nutrition-body">
          <div className="nutrition-calorie-row">
            <span className="nutrition-label">{featuredMetric.label}</span>
            <span className="nutrition-dots" aria-hidden="true" />
            <span className="nutrition-value nutrition-value--calories">
              {Number.isFinite(nutrition[featuredMetric.key])
                ? `${nutrition[featuredMetric.key]} ${featuredMetric.unit}`
                : "—"}
            </span>
          </div>

          <div className="nutrition-grid">
            {macroMetrics.map((metric) => {
              const rawVal = nutrition[metric.key];
              const displayVal = Number.isFinite(rawVal)
                ? `${rawVal} ${metric.unit}`
                : "—";

              return (
                <div key={metric.key} className="nutrition-row">
                  <span className="nutrition-label">{metric.label}</span>
                  <span className="nutrition-dots" aria-hidden="true" />
                  <span className="nutrition-value">{displayVal}</span>
                </div>
              );
            })}
          </div>

          <p className="nutrition-disclaimer">
            Estimated values per serving; may vary with ingredients and preparation.
          </p>
        </div>
      )}
    </section>
  );
}
