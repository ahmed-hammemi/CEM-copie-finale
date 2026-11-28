
let commonChart = null;

function calculateCurrent(time, currentMaximum, frequency, waveform, riseTime, dutyCycle) {
    const period = 1 / frequency;
    const phase = ((time % period) + period) % period;
    const pulseWidth = period * dutyCycle / 100;

    if (waveform === "sine") {
        const omega = 2 * Math.PI * frequency;
        return {
            current: currentMaximum * Math.sin(omega * time),
            derivative: currentMaximum * omega * Math.cos(omega * time)
        };
    }

    if (waveform === "square") {
        if (phase < riseTime) {
            return {
                current: -currentMaximum + 2 * currentMaximum * phase / riseTime,
                derivative: 2 * currentMaximum / riseTime
            };
        }

        if (phase < period / 2) {
            return { current: currentMaximum, derivative: 0 };
        }

        if (phase < period / 2 + riseTime) {
            return {
                current: currentMaximum - 2 * currentMaximum * (phase - period / 2) / riseTime,
                derivative: -2 * currentMaximum / riseTime
            };
        }

        return { current: -currentMaximum, derivative: 0 };
    }

    const highDuration = waveform === "pulse" ? period / 4 : pulseWidth;

    if (phase < riseTime) {
        return {
            current: currentMaximum * phase / riseTime,
            derivative: currentMaximum / riseTime
        };
    }

    if (phase < highDuration - riseTime) {
        return { current: currentMaximum, derivative: 0 };
    }

    if (phase < highDuration) {
        return {
            current: currentMaximum * (highDuration - phase) / riseTime,
            derivative: -currentMaximum / riseTime
        };
    }

    return { current: 0, derivative: 0 };
}

function simulateCommonImpedance(compare = false) {
    const resistance = Number(document.getElementById("resistance").value);
    const inductance = Number(document.getElementById("inductance").value) * 1e-6;
    const currentMaximum = Number(document.getElementById("current").value);
    const frequency = Number(document.getElementById("frequency").value);
    const waveform = document.getElementById("currentWaveform").value;
    const riseTime = Number(document.getElementById("currentRiseTime").value) * 1e-3;
    const dutyCycle = Number(document.getElementById("currentDutyCycle").value);
    const waveformNames = {
        sine: "sinusoïdal",
        square: "carré à fronts finis",
        pulse: "impulsionnel",
        pwm: "PWM simplifié"
    };
    const status = document.getElementById("status");

    if (
        !Number.isFinite(resistance) || resistance < 0 ||
        !Number.isFinite(inductance) || inductance < 0 ||
        !Number.isFinite(currentMaximum) || currentMaximum < 0 ||
        !Number.isFinite(frequency) || frequency <= 0 ||
        !waveformNames[waveform] ||
        !Number.isFinite(riseTime) || riseTime <= 0 ||
        !Number.isFinite(dutyCycle) || dutyCycle < 10 || dutyCycle > 90
    ) {
        status.textContent = "Veuillez vérifier les paramètres saisis.";
        return;
    }

    const period = 1 / frequency;
    const transitionWidth = waveform === "square"
        ? period / 2
        : waveform === "pulse"
            ? period / 4
            : Math.min(period * dutyCycle / 100, period * (1 - dutyCycle / 100));

    if (waveform !== "sine" && riseTime >= transitionWidth) {
        status.textContent = "Le temps de montée doit rester inférieur à la durée du front choisi.";
        return;
    }

    const factor = 0.5;
    const scenarios = [
        { id: "resistance", label: "Réduction de Rc", resistance: resistance * factor, inductance },
        { id: "inductance", label: "Réduction de Lc", resistance, inductance: inductance * factor },
        { id: "combined", label: "Réduction de Rc et Lc", resistance: resistance * factor, inductance: inductance * factor }
    ];
    const duration = 3 / frequency;
    const samples = waveform === "sine"
        ? 500
        : Math.max(500, Math.ceil((duration / riseTime) * 20));

    if (samples > 50000) {
        status.textContent = "Le temps de montée est trop court pour cette simulation. Augmentez-le.";
        return;
    }
    const labels = [];
    const resistiveData = [];
    const inductiveData = [];
    const totalData = [];
    const scenarioData = Object.fromEntries(
        scenarios.map(scenario => [scenario.id, []])
    );
    let maxTotal = 0;
    let maxResistive = 0;
    let maxInductive = 0;
    const scenarioMaximums = Object.fromEntries(
        scenarios.map(scenario => [scenario.id, 0])
    );

    for (let i = 0; i <= samples; i++) {
        const time = (i / samples) * duration;
        const signal = calculateCurrent(
            time, currentMaximum, frequency, waveform, riseTime, dutyCycle
        );
        const current = signal.current;
        const derivative = signal.derivative;
        const resistiveVoltage = resistance * current;
        const inductiveVoltage = inductance * derivative;
        const totalVoltage = resistiveVoltage + inductiveVoltage;

        labels.push((time * 1000).toFixed(2));
        resistiveData.push(resistiveVoltage);
        inductiveData.push(inductiveVoltage);
        totalData.push(totalVoltage);
        maxTotal = Math.max(maxTotal, Math.abs(totalVoltage));
        maxResistive = Math.max(maxResistive, Math.abs(resistiveVoltage));
        maxInductive = Math.max(maxInductive, Math.abs(inductiveVoltage));

        scenarios.forEach(scenario => {
            const voltage =
                scenario.resistance * current +
                scenario.inductance * derivative;
            scenarioData[scenario.id].push(voltage);
            scenarioMaximums[scenario.id] = Math.max(
                scenarioMaximums[scenario.id],
                Math.abs(voltage)
            );
        });
    }

    const maxProtected = compare ? scenarioMaximums.combined : 0;
    document.getElementById("maxVoltage").textContent = maxTotal.toFixed(4) + " V";
    document.getElementById("resistiveVoltage").textContent = maxResistive.toFixed(4) + " V";
    document.getElementById("inductiveVoltage").textContent = maxInductive.toFixed(4) + " V";
    document.getElementById("protectedMaxVoltage").textContent =
        compare ? maxProtected.toFixed(4) + " V" : "-- V";

    updateSchematic(compare, scenarios[2], resistance, inductance);

    document.getElementById("comparisonResults").hidden = !compare;
    if (compare) {
        displayComparisonTable(maxTotal, resistance, inductance, scenarios, scenarioMaximums);
    }

    updateInterpretation(
        maxResistive, maxInductive, maxTotal, maxProtected, compare,
        resistance, inductance, frequency, waveformNames[waveform]
    );
    updateIndicators(maxTotal, maxProtected, compare);
    status.textContent = compare
        ? "Comparaison des trois scénarios terminée avec un courant " + waveformNames[waveform] + "."
        : "Simulation terminée avec un courant " + waveformNames[waveform] + ".";

    const colors = ["#5edca4", "#bca7ff", "#62e8ea"];
    const components = [
        {
            label: "Tension résistive VR (V)",
            data: resistiveData,
            borderColor: "#56aaff",
            borderWidth: 2,
            pointRadius: 0
        },
        {
            label: "Tension inductive VL (V)",
            data: inductiveData,
            borderColor: "#e6a23c",
            borderWidth: 2,
            pointRadius: 0
        }
    ];
    const reference = {
        label: "Tension totale sans protection (V)",
        data: totalData,
        borderColor: "#ff8193",
        borderWidth: 3,
        pointRadius: 0
    };
    const datasets = compare ? [reference] : [...components, reference];

    if (compare) {
        const linePatterns = [[9, 5], [3, 5], [10, 4, 3, 4]];
        scenarios.forEach((scenario, index) => {
            datasets.push({
                label: scenario.label + " (V)",
                data: scenarioData[scenario.id],
                borderColor: colors[index],
                borderWidth: 2,
                borderDash: linePatterns[index],
                pointRadius: 0
            });
        });
    }

    if (commonChart) {
        commonChart.data.labels = labels;
        commonChart.data.datasets = datasets;
        commonChart.update();
    } else {
        commonChart = new Chart(
            document.getElementById("commonChart"),
            {
                type: "line",
                data: { labels, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { intersect: false, mode: "index" },
                    plugins: {
                        title: {
                            display: true,
                            text: "Comparaison des tensions parasites"
                        },
                        legend: { position: "bottom" }
                    },
                    scales: {
                        x: { title: { display: true, text: "Temps (ms)" } },
                        y: { title: { display: true, text: "Tension (V)" } }
                    }
                }
            }
        );
    }
}
function updateSchematic(compare, selectedScenario, resistance, inductance) {
    const displayedResistance = compare ? selectedScenario.resistance : resistance;
    const displayedInductance = compare ? selectedScenario.inductance : inductance;
    const scenarioLabel = compare ? selectedScenario.label : "Sans protection";

    document.getElementById("schematicResistance").textContent =
        displayedResistance.toFixed(4);
    document.getElementById("schematicInductance").textContent =
        (displayedInductance * 1e6).toFixed(2);
    document.getElementById("schematicScenario").textContent =
        "Valeurs affichées pour le scénario « " + scenarioLabel + " ».";
}

function displayComparisonTable(maxTotal, resistance, inductance, scenarios, scenarioMaximums) {
    const tableBody = document.getElementById("comparisonTableBody");
    tableBody.replaceChildren();

    const rows = [
        {
            label: "Sans protection",
            resistance,
            inductance,
            maximum: maxTotal,
            reduction: null
        },
        ...scenarios.map(scenario => ({
            label: scenario.label,
            resistance: scenario.resistance,
            inductance: scenario.inductance,
            maximum: scenarioMaximums[scenario.id],
            reduction: maxTotal > 0
                ? ((maxTotal - scenarioMaximums[scenario.id]) / maxTotal) * 100
                : null
        }))
    ];

    rows.forEach(row => {
        const tableRow = document.createElement("tr");
        const values = [
            row.label,
            row.resistance.toFixed(4),
            (row.inductance * 1e6).toFixed(2),
            row.maximum.toFixed(4),
            row.reduction === null ? "—" : row.reduction.toFixed(2) + " %"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            tableRow.appendChild(cell);
        });

        tableBody.appendChild(tableRow);
    });
}

// Bouton de simulation normale
document.getElementById("simulateBtn")
    .addEventListener("click", function () {
        simulateCommonImpedance(false);
    });

// Bouton de comparaison

function updateInterpretation(
    maxResistive,
    maxInductive,
    maxTotal,
    maxProtected,
    compare,
    Rc,
    Lc,
    f,
    waveformLabel
) {

    // 1. Identifier la composante dominante
    const dominantElement =
        document.getElementById("dominantComponent");

    if (maxResistive > maxInductive) {
        dominantElement.textContent =
            "La composante résistive est dominante. " +
            "La résistance commune joue le rôle principal " +
            "dans la création de la tension parasite.";
    }
    else if (maxInductive > maxResistive) {
        dominantElement.textContent =
            "La composante inductive est dominante. " +
            "La variation rapide du courant et l'inductance " +
            "commune contribuent fortement à la perturbation.";
    }
    else {
        dominantElement.textContent =
            "Les composantes résistive et inductive ont " +
            "des amplitudes maximales égales.";
    }

    // 2. Analyser l'effet de la protection
    const protectionElement =
        document.getElementById("protectionAnalysis");

    if (compare) {

        if (maxTotal > 0) {
            const reduction =
                ((maxTotal - maxProtected) / maxTotal) * 100;

            protectionElement.textContent =
                "La tension parasite maximale passe de " +
                maxTotal.toFixed(4) + " V à " +
                maxProtected.toFixed(4) + " V. " +
                "La réduction obtenue dans ce modèle est de " +
                reduction.toFixed(2) + " %.";
        }
        else {
            protectionElement.textContent =
                "La tension parasite est nulle dans les deux scénarios.";
        }

    } else {
        protectionElement.textContent =
            "Lancez la comparaison pour observer l'effet " +
            "de la protection CEM.";
    }

    // 3. Interprétation physique
    const physicalElement =
        document.getElementById("physicalInterpretation");

    let physicalText =
        "La tension parasite résulte de la chute de tension " +
        "sur l'impédance commune. ";

    if (Rc > 0) {
        physicalText +=
            "La résistance commune de " + Rc +
            " Ω génère une composante résistive. ";
    }

    if (Lc > 0) {
        physicalText +=
            "L'inductance commune de " +
            (Lc * 1e6).toFixed(2) +
            " µH génère une composante liée à la variation du courant. ";
    }

    physicalText +=
        "Le courant étudié est " + waveformLabel +
        " à " + f + " Hz. La composante inductive dépend de la rapidité " +
        "de variation du courant, notamment pendant ses fronts.";

    physicalElement.textContent = physicalText;

    // 4. Recommandations techniques
    const recommendationsElement =
        document.getElementById("recommendations");

    recommendationsElement.innerHTML = "";

    const recommendations = [];

    if (maxResistive >= maxInductive) {
        recommendations.push(
            "Réduire la résistance des conducteurs communs."
        );

        recommendations.push(
            "Séparer les chemins de retour des circuits de puissance et de commande."
        );
    }

    if (maxInductive >= maxResistive) {
        recommendations.push(
            "Réduire la surface des boucles de courant."
        );

        recommendations.push(
            "Raccourcir les liaisons et limiter les variations rapides de courant lorsque possible."
        );
    }

    recommendations.push(
        "Améliorer les liaisons équipotentielles et appliquer une stratégie de câblage adaptée."
    );

    recommendations.forEach(function (recommendation) {
        const li = document.createElement("li");
        li.textContent = recommendation;
        recommendationsElement.appendChild(li);
    });
}

function updateIndicators(maxTotal, maxProtected, compare) {

    const level = document.getElementById("disturbanceLevel");
    const description = document.getElementById("disturbanceDescription");

    const reductionValue = document.getElementById("reductionValue");
    const reductionDescription =
        document.getElementById("reductionDescription");

    // Classification pédagogique de la perturbation
    level.className = "level-badge";

    if (maxTotal < 0.1) {

        level.textContent = "Faible";
        level.classList.add("level-low");

        description.textContent =
            "La tension parasite calculée est inférieure à 0,1 V.";

    } else if (maxTotal < 1) {

        level.textContent = "Modéré";
        level.classList.add("level-medium");

        description.textContent =
            "La tension parasite calculée est comprise entre 0,1 V et 1 V.";

    } else {

        level.textContent = "Élevé";
        level.classList.add("level-high");

        description.textContent =
            "La tension parasite calculée atteint ou dépasse 1 V.";
    }

    // Calcul de la réduction grâce à la protection
    if (compare && maxTotal > 0) {

        const reduction =
            ((maxTotal - maxProtected) / maxTotal) * 100;

        reductionValue.textContent =
            reduction.toFixed(2) + " %";

        reductionDescription.textContent =
            "Diminution de la tension parasite dans le scénario protégé.";

    } else {

        reductionValue.textContent = "-- %";

        reductionDescription.textContent =
            "Lancez une comparaison pour mesurer la réduction.";
    }
}

const demoControls = [
    ["demoResistance", "resistance", "demoResistanceValue"],
    ["demoInductance", "inductance", "demoInductanceValue"],
    ["demoCurrent", "current", "demoCurrentValue"],
    ["demoFrequency", "frequency", "demoFrequencyValue"]
];

demoControls.forEach(([sliderId, inputId, outputId]) => {
    const slider = document.getElementById(sliderId);
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);

    slider.addEventListener("input", () => {
        input.value = slider.value;
        output.textContent = slider.value;
        simulateCommonImpedance(false);
    });

    input.addEventListener("input", () => {
        slider.value = input.value;
        output.textContent = input.value;
    });
});

document.getElementById("demoPreset").addEventListener("change", event => {
    const presets = {
        default: { resistance: 0.5, inductance: 100, current: 2, frequency: 50, currentWaveform: "sine", currentRiseTime: 0.1, currentDutyCycle: 50 },
        resistive: { resistance: 2, inductance: 20, current: 2, frequency: 50, currentWaveform: "sine", currentRiseTime: 0.1, currentDutyCycle: 50 },
        inductive: { resistance: 0.1, inductance: 500, current: 2, frequency: 500, currentWaveform: "sine", currentRiseTime: 0.1, currentDutyCycle: 50 },
        fastPwm: { resistance: 0.5, inductance: 100, current: 2, frequency: 1000, currentWaveform: "pwm", currentRiseTime: 0.02, currentDutyCycle: 50 }
    };
    const preset = presets[event.target.value];

    Object.entries(preset).forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input) input.value = value;
    });

    demoControls.forEach(([sliderId, inputId, outputId]) => {
        const input = document.getElementById(inputId);
        document.getElementById(sliderId).value = input.value;
        document.getElementById(outputId).textContent = input.value;
    });
    simulateCommonImpedance(false);
});

document.getElementById("resetDemoBtn").addEventListener("click", () => {
    document.getElementById("demoPreset").value = "default";
    document.getElementById("demoPreset").dispatchEvent(new Event("change"));
});

document.getElementById("fullscreenChartBtn").addEventListener("click", async () => {
    const chartContainer = document.getElementById("commonChart").parentElement;
    if (!chartContainer.requestFullscreen) {
        document.getElementById("status").textContent =
            "Le plein écran n'est pas disponible dans ce navigateur.";
        return;
    }

    try {
        await chartContainer.requestFullscreen();
    } catch {
        document.getElementById("status").textContent =
            "Impossible d'afficher le graphique en plein écran.";
    }
});

document.getElementById("guidedComparisonBtn").addEventListener("click", () => simulateCommonImpedance(true));
