
/* ==========================================
   SIMULATION DE LA DIAPHONIE CAPACITIVE
   Projet académique - Compatibilité électromagnétique
========================================== */

// 1. REFERENCES HTML

const capacitanceInput = document.getElementById("capacitance");
const victimCapacitanceInput = document.getElementById("victimCapacitance");
const resistanceInput = document.getElementById("resistance");
const frequencyInput = document.getElementById("frequency");
const voltageInput = document.getElementById("voltage");
const riseTimeInput = document.getElementById("riseTime");
const simulateBtn = document.getElementById("simulateBtn");

// Graphiques
let signalChart = null;
let currentChart = null;


// ==========================================
// 2. GENERATION DU SIGNAL PERTURBATEUR
// ==========================================

function generateVoltage(t, voltage, frequency, riseTime) {

    const period = 1 / frequency;
    const phase = (t % period) / period;

    const risePhase = riseTime / period;
    const fallStart = 0.5;
    const fallPhase = risePhase;

    // Front montant
    if (phase < risePhase) {
        return voltage * phase / risePhase;
    }

    // Plateau positif
    if (phase < fallStart) {
        return voltage;
    }

    // Front descendant
    if (phase < fallStart + fallPhase) {
        return voltage * (
            1 - (phase - fallStart) / fallPhase
        );
    }

    // Tension nulle
    return 0;
}


// ==========================================
// 3. DERIVEE DU SIGNAL
// ==========================================

function generateVoltageDerivative(
    t, voltage, frequency, riseTime
) {

    const period = 1 / frequency;
    const phase = (t % period) / period;

    const risePhase = riseTime / period;
    const fallStart = 0.5;

    // Front montant
    if (phase < risePhase) {
        return voltage / riseTime;
    }

    // Plateau
    if (phase < fallStart) {
        return 0;
    }

    // Front descendant
    if (phase < fallStart + risePhase) {
        return -voltage / riseTime;
    }

    return 0;
}


// ==========================================
// 4. SIMULATION MATHEMATIQUE
// ==========================================

function simulate(compare = false) {

    // Lecture des paramètres

    const Cm = Number(capacitanceInput.value) * 1e-12;

    const Cv = Number(victimCapacitanceInput.value) * 1e-9;

    const Rin = Number(resistanceInput.value);

    const frequency = Number(frequencyInput.value);

    const voltage = Number(voltageInput.value);

    const riseTime = Number(riseTimeInput.value) * 1e-6;


    // Vérification des paramètres

    if (
        !Number.isFinite(Cm) ||
        !Number.isFinite(Cv) ||
        !Number.isFinite(Rin) ||
        !Number.isFinite(frequency) ||
        !Number.isFinite(voltage) ||
        !Number.isFinite(riseTime) ||
        Cm <= 0 || Cv <= 0 || Rin <= 0 ||
        frequency <= 0 || voltage <= 0 || riseTime <= 0
    ) {
        alert("Veuillez saisir des paramètres strictement positifs.");
        return;
    }

    const period = 1 / frequency;

    if (riseTime >= period / 2) {
        alert("Le temps de montée doit être inférieur à la demi-période.");
        return;
    }


    // Paramètres numériques

    const duration = 3 * period;
    const targetStep = Math.min(riseTime / 10, period / 500);
    const maximumSteps = Math.ceil(duration / targetStep) + 20;

    if (maximumSteps > 500000) {
        alert("Simulation trop longue. Augmentez le temps de montée ou réduisez la fréquence.");
        return;
    }

    const reference = solveCapacitive(Cm, Cv, Rin, frequency, voltage, riseTime, targetStep, maximumSteps);
    const scenarios = compare ? [
        { label: "Réduction de Cm", capacitance: Cm / 2, resistance: Rin, color: "#5edca4", dash: [9, 5] },
        { label: "Réduction de Rin", capacitance: Cm, resistance: Rin / 2, color: "#bca7ff", dash: [3, 5] },
        { label: "Réduction de Cm et Rin", capacitance: Cm / 2, resistance: Rin / 2, color: "#62e8ea", dash: [10, 4, 3, 4] }
    ].map(scenario => ({
        ...scenario,
        result: solveCapacitive(
            scenario.capacitance, Cv, scenario.resistance, frequency,
            voltage, riseTime, targetStep, maximumSteps
        )
    })) : [];
    displayCharts(reference.time, reference.source, reference.victim, reference.current, scenarios);

    document.getElementById("maxCurrent").textContent =
        (Cm * voltage / riseTime * 1e6).toFixed(3) + " µA";
    document.getElementById("maxVoltage").textContent = reference.maximum.toFixed(3) + " V";
    document.getElementById("timeConstant").textContent = (reference.tau * 1e6).toFixed(3) + " µs";

    document.getElementById("capacitiveComparison").hidden = !compare;
    document.getElementById("capacitiveCurrentNote").hidden = !compare;
    if (compare) {
        const table = document.getElementById("capacitiveComparisonBody");
        const rows = [{ label: "Sans protection", capacitance: Cm, resistance: Rin, result: reference }, ...scenarios];
        table.replaceChildren(...rows.map((scenario, index) => {
            const row = document.createElement("tr");
            const peak = scenario.result.maximum;
            const reduction = index && reference.maximum > 0
                ? ((1 - peak / reference.maximum) * 100).toFixed(2) + " %"
                : "—";
            const values = [
                scenario.label,
                (scenario.capacitance * 1e12).toFixed(2),
                scenario.resistance.toFixed(2),
                peak.toFixed(3),
                reduction
            ];
            values.forEach((value, column) => {
                const cell = document.createElement(column === 0 ? "th" : "td");
                if (column === 0) cell.scope = "row";
                cell.textContent = value;
                row.appendChild(cell);
            });
            return row;
        }));
    }
    document.getElementById("status").textContent = compare
        ? "Comparaison terminée."
        : "Simulation sans protection terminée.";
}

function solveCapacitive(Cm, Cv, Rin, frequency, voltage, riseTime, targetStep, maximumSteps) {
    const period = 1 / frequency;
    const duration = 3 * period;
    const totalCapacitance = Cm + Cv;
    const tau = Rin * totalCapacitance;
    const couplingRatio = Cm / totalCapacitance;
    const sampleEvery = Math.max(1, Math.ceil(maximumSteps / 5000));
    const timeData = [];
    const sourceData = [];
    const victimData = [];
    const currentData = [];
    const transitionTimes = [
        riseTime,
        period / 2,
        period / 2 + riseTime,
        period
    ];
    let victimVoltage = 0;
    let maxVictimVoltage = 0;
    let time = 0;
    let stepIndex = 0;

    while (time < duration) {
        const phase = time % period;
        const nextTransition = transitionTimes.find(
            transition => transition > phase + 1e-15
        );
        const timeToTransition = nextTransition
            ? nextTransition - phase
            : period - phase;
        const step = Math.min(
            targetStep,
            timeToTransition,
            duration - time
        );
        const sourceVoltage = generateVoltage(
            time, voltage, frequency, riseTime
        );
        const sourceSlope = generateVoltageDerivative(
            time, voltage, frequency, riseTime
        );
        const capacitiveCurrent = Cm * sourceSlope;

        if (stepIndex % sampleEvery === 0) {
            timeData.push(Number((time * 1e6).toFixed(3)));
            sourceData.push(sourceVoltage);
            victimData.push(victimVoltage);
            currentData.push(capacitiveCurrent * 1e6);
        }

        const midpointSlope = generateVoltageDerivative(
            time + step / 2, voltage, frequency, riseTime
        );
        const decay = Math.exp(-step / tau);
        const integratedInput = -Math.expm1(-step / tau);

        // L'intégration s'arrête aux changements de pente du signal.
        victimVoltage =
            victimVoltage * decay +
            couplingRatio * midpointSlope * tau * integratedInput;
        maxVictimVoltage = Math.max(
            maxVictimVoltage,
            Math.abs(victimVoltage)
        );

        time += step;
        stepIndex++;
    }

    if (timeData.at(-1) !== Number((duration * 1e6).toFixed(3))) {
        timeData.push(Number((duration * 1e6).toFixed(3)));
        sourceData.push(generateVoltage(duration, voltage, frequency, riseTime));
        victimData.push(victimVoltage);
        currentData.push(
            Cm * generateVoltageDerivative(duration, voltage, frequency, riseTime) * 1e6
        );
    }

    return {
        time: timeData,
        source: sourceData,
        victim: victimData,
        current: currentData,
        maximum: maxVictimVoltage,
        tau
    };
}

// ==========================================
// 8. CREATION DES GRAPHIQUES
// ==========================================

function displayCharts(time, source, victim, current, scenarios) {
    const solutionVoltage = scenarios.map(scenario => ({
        label: scenario.label + " (V)",
        data: scenario.result.victim,
        borderColor: scenario.color,
        borderDash: scenario.dash,
        borderWidth: 2,
        pointRadius: 0,
        yAxisID: "y1"
    }));

    const reducedCapacitance = scenarios[0];
    const solutionCurrent = reducedCapacitance ? [{
        label: "Courant avec Cm réduit, seul ou avec Rin (µA)",
        data: reducedCapacitance.result.current,
        borderColor: reducedCapacitance.color,
        borderDash: reducedCapacitance.dash,
        borderWidth: 2,
        pointRadius: 0
    }] : [];

    // Destruction des anciens graphiques

    if (signalChart) {
        signalChart.destroy();
    }

    if (currentChart) {
        currentChart.destroy();
    }


    // ======================================
    // GRAPHIQUE 1 : TENSIONS ELECTRIQUES
    // ======================================

    signalChart = new Chart(
        document.getElementById("signalChart"),
        {

            type: "line",

            data: {

                labels: time,

                datasets: [

                    {
                        label: "Tension perturbatrice (V)",

                        data: source,

                        borderColor: "#56aaff",

                        borderWidth: 2,

                        pointRadius: 0,

                        yAxisID: "y"
                    },

                    {
                        label: "Tension parasite sans protection (V)",

                        data: victim,

                        borderColor: "#ff8193",

                        borderWidth: 2,

                        pointRadius: 0,

                        yAxisID: "y1"
                    },
                    ...solutionVoltage

                ]

            },


            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: false,

                interaction: {
                    mode: "index",
                    intersect: false
                },


                plugins: {

                    legend: {
                        position: "top"
                    }

                },


                scales: {

                    x: {

                        ticks: {
                            maxTicksLimit: 12
                        },

                        title: {
                            display: true,
                            text: "Temps (µs)"
                        }

                    },


                    y: {

                        type: "linear",

                        position: "left",

                        title: {
                            display: true,
                            text: "Tension perturbatrice (V)"
                        }

                    },


                    y1: {

                        type: "linear",

                        position: "right",

                        title: {
                            display: true,
                            text: "Tension parasite (V)"
                        },

                        grid: {
                            drawOnChartArea: false
                        }

                    }

                }

            }

        }

    );


    // ======================================
    // GRAPHIQUE 2 : COURANT PARASITE
    // ======================================

    currentChart = new Chart(
        document.getElementById("currentChart"),
        {

            type: "line",

            data: {

                labels: time,

                datasets: [

                    {

                        label: scenarios.length ? "Courant de référence ou Rin réduit (µA)" : "Courant parasite sans protection (µA)",

                        data: current,

                        borderColor: "#5edca4",

                        borderWidth: 2,

                        pointRadius: 0

                    },
                    ...solutionCurrent
                ]

            },


            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: false,


                plugins: {

                    legend: {
                        position: "top"
                    }

                },


                scales: {

                    x: {

                        ticks: {
                            maxTicksLimit: 12
                        },

                        title: {
                            display: true,
                            text: "Temps (µs)"
                        }

                    },


                    y: {

                        title: {
                            display: true,
                            text: "Courant parasite (µA)"
                        }

                    }

                }

            }

        }

    );

}


// ==========================================
// 9. BOUTON DE SIMULATION
// ==========================================

simulateBtn.addEventListener("click", () => simulate());
document.getElementById("compareCapacitiveBtn").addEventListener("click", () => simulate(true));

const capacitiveDemoControls = [
    ["demoCapacitance", capacitanceInput, "demoCapacitanceValue"],
    ["demoVictimCapacitance", victimCapacitanceInput, "demoVictimCapacitanceValue"],
    ["demoResistance", resistanceInput, "demoResistanceValue"],
    ["demoFrequency", frequencyInput, "demoFrequencyValue"],
    ["demoVoltage", voltageInput, "demoVoltageValue"],
    ["demoRiseTime", riseTimeInput, "demoRiseTimeValue"]
];

capacitiveDemoControls.forEach(([sliderId, numberInput, outputId]) => {
    const slider = document.getElementById(sliderId);
    const output = document.getElementById(outputId);

    slider.addEventListener("input", () => {
        numberInput.value = slider.value;
        output.textContent = slider.value;
        simulate();
    });

    numberInput.addEventListener("input", () => {
        slider.value = numberInput.value;
        output.textContent = numberInput.value;
    });
});

document.getElementById("capacitiveDemoPreset").addEventListener("change", event => {
    const presets = {
        default: {
            capacitance: 100,
            victimCapacitance: 1,
            resistance: 10000,
            frequency: 1000,
            voltage: 100,
            riseTime: 1
        },
        lowCoupling: {
            capacitance: 20,
            victimCapacitance: 2,
            resistance: 10000,
            frequency: 1000,
            voltage: 24,
            riseTime: 1
        },
        longCable: {
            capacitance: 250,
            victimCapacitance: 3,
            resistance: 10000,
            frequency: 500,
            voltage: 48,
            riseTime: 2
        },
        fastEdge: {
            capacitance: 100,
            victimCapacitance: 1,
            resistance: 10000,
            frequency: 1000,
            voltage: 100,
            riseTime: 0.1
        }
    };
    const preset = presets[event.target.value];

    Object.entries(preset).forEach(([id, value]) => {
        document.getElementById(id).value = value;
    });

    capacitiveDemoControls.forEach(([sliderId, numberInput, outputId]) => {
        const slider = document.getElementById(sliderId);
        slider.value = numberInput.value;
        document.getElementById(outputId).textContent = numberInput.value;
    });

    simulate();
});

document.getElementById("resetCapacitiveDemoBtn").addEventListener("click", () => {
    const preset = document.getElementById("capacitiveDemoPreset");
    preset.value = "default";
    preset.dispatchEvent(new Event("change"));
});

[
    ["fullscreenSignalChartBtn", "signalChartContainer"],
    ["fullscreenCurrentChartBtn", "currentChartContainer"]
].forEach(([buttonId, containerId]) => {
    document.getElementById(buttonId).addEventListener("click", async () => {
        const container = document.getElementById(containerId);
        if (!container.requestFullscreen) {
            document.getElementById("status").textContent =
                "Le plein écran n'est pas disponible dans ce navigateur.";
            return;
        }

        try {
            await container.requestFullscreen();
        } catch {
            document.getElementById("status").textContent =
                "Impossible d'afficher ce graphique en plein écran.";
        }
    });
});
