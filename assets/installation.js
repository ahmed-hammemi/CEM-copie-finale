const componentDetails = {
    drive: {
        title: "Variateur de vitesse (VFD)",
        description: "Le variateur commande la vitesse du moteur en faisant varier la fréquence et la tension d'alimentation.",
        role: "Il constitue une source potentielle de perturbations électromagnétiques, notamment à cause de la commutation électronique."
    },

    motor: {
        title: "Moteur triphasé",
        description: "Le moteur transforme l'énergie électrique fournie par le variateur en énergie mécanique.",
        role: "Il est alimenté par le câble de puissance et peut être concerné par les perturbations conduites et rayonnées."
    },

    plc: {
        title: "Automate programmable (PLC)",
        description: "L'automate reçoit les informations des capteurs et exécute les fonctions de commande de l'installation.",
        role: "Une perturbation sur ses entrées peut provoquer une mesure incorrecte ou une mauvaise interprétation du signal."
    },

    sensor: {
        title: "Capteur industriel",
        description: "Le capteur mesure une grandeur physique et transmet une information électrique à l'automate.",
        role: "Son signal peut être perturbé par un couplage capacitif ou par une variation de potentiel de sa référence électrique."
    },

    power: {
        title: "Câble de puissance",
        description: "Ce câble transporte l'énergie électrique entre le variateur et le moteur.",
        role: "Ses variations de tension et ses commutations peuvent contribuer aux perturbations capacitives."
    },

    control: {
        title: "Câble de commande",
        description: "Ce câble transporte le signal de mesure entre le capteur et l'automate.",
        role: "Sa proximité avec le câble de puissance peut favoriser la diaphonie capacitive."
    },

    ground: {
        title: "Impédance commune (Zc)",
        description: "Le tronçon violet entre A (0 V de l’automate) et B (0 V du capteur) appartient aux deux boucles dans le modèle.",
        role: "Le courant perturbateur traverse Zc et y crée une chute de tension. Cette chute décale la référence du circuit de commande et peut fausser la mesure du capteur."
    },

    pe: {
        title: "Conducteur de protection (PE)",
        description: "Le conducteur PE relie les carcasses métalliques des équipements à la terre de protection.",
        role: "Il assure la protection électrique. Il est distinct du retour 0 V du signal et ne constitue pas le retour normal du courant du capteur."
    }
};


const detailsPanel = document.getElementById("componentDetails");

const equipmentElements = document.querySelectorAll(".equipment");

function showComponentDetails(componentId) {
    const component = componentDetails[componentId];

    if (!component || !detailsPanel) return;

    detailsPanel.innerHTML = `
        <h3>${component.title}</h3>
        <p>${component.description}</p>
        <p><strong>Rôle dans l'étude CEM :</strong> ${component.role}</p>
    `;

    equipmentElements.forEach(element => {
        element.classList.toggle(
            "selected",
            element.dataset.component === componentId
        );
    });
}

equipmentElements.forEach(element => {

    element.addEventListener("click", () => {
        showComponentDetails(element.dataset.component);
    });

    element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            showComponentDetails(element.dataset.component);
        }
    });

});
