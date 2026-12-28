
/* =========================================================
   PTK — ANNONCE DYNAMIQUE DU CAMP TECHNOLOGIQUE
   Fichier : js/accueil-camp.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", initialiserAccueilCamp);

async function initialiserAccueilCamp() {
    const supabase = window.ptkSupabase;

    if (!supabase) {
        console.warn("PTK : connexion Supabase introuvable.");
        return;
    }

    const elements = {
        eyebrow: document.getElementById("hero-eyebrow"),
        titre: document.getElementById("hero-titre"),
        description: document.getElementById("hero-description"),
        actions: document.getElementById("hero-actions"),
        trust: document.getElementById("hero-trust"),
        noteTitre: document.getElementById("hero-note-titre"),
        noteDescription: document.getElementById("hero-note-description"),
        compteRebours: document.getElementById("hero-compte-rebours"),
        compteValeurs: document.getElementById("hero-compte-rebours-valeurs"),
        statut: document.getElementById("hero-camp-statut")
    };

    if (
        !elements.eyebrow ||
        !elements.titre ||
        !elements.description ||
        !elements.actions
    ) {
        console.warn("PTK : éléments du bandeau d'accueil introuvables.");
        return;
    }

    const { data: camp, error } = await supabase
        .from("formations")
        .select(`
            id,
            nom,
            description,
            date_debut,
            date_fin,
            date_ouverture_inscriptions,
            date_cloture_inscriptions,
            statut_activite,
            statut_inscriptions,
            est_publiee,
            afficher_accueil
        `)
        .eq("type", "camp_technologique")
        .eq("est_publiee", true)
        .eq("afficher_accueil", true)
        .maybeSingle();

    if (error) {
        console.error("PTK : impossible de charger le Camp publié.", error);
        return;
    }

    // Aucun Camp publié : conserver l'accueil habituel.
    if (!camp) {
        return;
    }

    // Après la date de fin : retrouver automatiquement l'accueil normal.
    if (camp.date_fin && estCampTermine(camp.date_fin)) {
        console.info("PTK : le Camp est terminé. Accueil normal affiché.");
        return;
    }

    afficherAnnonceCamp(camp, elements);
}


/* =========================================================
   DATES ET HEURE DE DAKAR
   ========================================================= */

function obtenirDateDakar() {
    const parties = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Dakar",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const valeurs = {};

    parties.forEach(partie => {
        valeurs[partie.type] = partie.value;
    });

    return `${valeurs.year}-${valeurs.month}-${valeurs.day}`;
}


function dateValide(date) {
    return typeof date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(date);
}


function estCampTermine(dateFin) {
    if (!dateValide(dateFin)) {
        return false;
    }

    // La date de fin est incluse dans la période du Camp.
    return obtenirDateDakar() > dateFin;
}


function verifierOuvertureCandidatures(camp) {
    if (
        !dateValide(camp.date_ouverture_inscriptions) ||
        !dateValide(camp.date_cloture_inscriptions)
    ) {
        return false;
    }

    const aujourdHui = obtenirDateDakar();

    return (
        aujourdHui >= camp.date_ouverture_inscriptions &&
        aujourdHui <= camp.date_cloture_inscriptions
    );
}


/* =========================================================
   AFFICHAGE DE L'ANNONCE DU CAMP
   ========================================================= */

function afficherAnnonceCamp(camp, elements) {
    const nomCamp = camp.nom || "Camp technologique";

    const description =
        camp.description ||
        "Une initiative éducative pour découvrir, apprendre et expérimenter les technologies.";

    const candidaturesOuvertes = verifierOuvertureCandidatures(camp);

    const aujourdHui = obtenirDateDakar();

    const dateOuverture = camp.date_ouverture_inscriptions;
    const dateCloture = camp.date_cloture_inscriptions;

    // Bandeau supérieur.
    elements.eyebrow.textContent =
        "PASSERELLE TECH KÉDOUGOU · ÉDITION SPÉCIALE";

    // Titre principal.
    elements.titre.replaceChildren();

    const titrePrincipal = document.createTextNode("Découvrez notre ");
    const titreAccentue = document.createElement("span");

    titreAccentue.textContent = nomCamp;

    elements.titre.append(titrePrincipal, titreAccentue);

    // Description.
    elements.description.textContent = description;

    // Boutons d'action.
    elements.actions.replaceChildren();

    const boutonPrincipal = document.createElement("a");

    boutonPrincipal.className = "btn";
    boutonPrincipal.href = "Candidature-camp.html";
    boutonPrincipal.textContent = "Postuler à ma candidature";

    const boutonSecondaire = document.createElement("a");

    boutonSecondaire.className = "btn btn-secondary";
    boutonSecondaire.href = "Camp-technologique.html";
    boutonSecondaire.textContent = "Découvrir le Camp";

    elements.actions.append(boutonPrincipal, boutonSecondaire);

    // Mots-clés.
    if (elements.trust) {
        elements.trust.replaceChildren();

        ["Formation", "Innovation", "Expérimentation"].forEach(texte => {
            const item = document.createElement("span");
            item.textContent = texte;
            elements.trust.appendChild(item);
        });
    }

    // Carte latérale.
    if (elements.noteTitre) {
        elements.noteTitre.textContent = nomCamp;
    }

    if (elements.noteDescription) {
        elements.noteDescription.textContent =
            "Une initiative de Passerelle Tech Kédougou pour encourager la découverte, l'apprentissage et la pratique technologique.";
    }

    // Statut des candidatures.
    if (elements.statut) {
        elements.statut.hidden = false;

        if (candidaturesOuvertes) {
            elements.statut.textContent =
                "Les candidatures sont ouvertes.";
        } else if (dateCloture && aujourdHui > dateCloture) {
            elements.statut.textContent =
                "Les candidatures sont clôturées.";
        } else if (dateOuverture && aujourdHui < dateOuverture) {
            elements.statut.textContent =
                "Les candidatures ouvriront prochainement.";
        } else {
            elements.statut.textContent =
                "Les dates des candidatures seront communiquées prochainement.";
        }
    }

    // Compte à rebours jusqu'au début du Camp.
    initialiserCompteRebours(camp.date_debut, elements);
}


/* =========================================================
   COMPTE À REBOURS
   ========================================================= */

function initialiserCompteRebours(dateDebut, elements) {
    if (!elements.compteRebours || !elements.compteValeurs) {
        return;
    }

    elements.compteRebours.hidden = true;
    elements.compteValeurs.replaceChildren();

    if (!dateValide(dateDebut)) {
        return;
    }

    // Les dates de la base sont de type DATE.
    // Dakar est en UTC+0.
    const dateCible = new Date(`${dateDebut}T00:00:00+00:00`);

    if (Number.isNaN(dateCible.getTime())) {
        console.warn("PTK : date de début du Camp invalide.");
        return;
    }

    if (dateCible.getTime() <= Date.now()) {
        return;
    }

    elements.compteRebours.hidden = false;

    const unites = [
        { cle: "jours", libelle: "JOURS" },
        { cle: "heures", libelle: "HEURES" },
        { cle: "minutes", libelle: "MINUTES" },
        { cle: "secondes", libelle: "SECONDES" }
    ];

    const affichages = {};

    unites.forEach(unite => {
        const conteneur = document.createElement("div");
        conteneur.className = "hero-countdown-unit";

        const nombre = document.createElement("span");
        nombre.className = "hero-countdown-number";
        nombre.textContent = "00";

        const libelle = document.createElement("span");
        libelle.className = "hero-countdown-caption";
        libelle.textContent = unite.libelle;

        conteneur.append(nombre, libelle);
        elements.compteValeurs.appendChild(conteneur);

        affichages[unite.cle] = nombre;
    });

    let intervalle = null;

    function actualiser() {
        const difference = dateCible.getTime() - Date.now();

        if (difference <= 0) {
            elements.compteRebours.hidden = true;
            clearInterval(intervalle);
            return;
        }

        const jours = Math.floor(
            difference / (1000 * 60 * 60 * 24)
        );

        const heures = Math.floor(
            (difference / (1000 * 60 * 60)) % 24
        );

        const minutes = Math.floor(
            (difference / (1000 * 60)) % 60
        );

        const secondes = Math.floor(
            (difference / 1000) % 60
        );

        affichages.jours.textContent =
            String(jours).padStart(2, "0");

        affichages.heures.textContent =
            String(heures).padStart(2, "0");

        affichages.minutes.textContent =
            String(minutes).padStart(2, "0");

        affichages.secondes.textContent =
            String(secondes).padStart(2, "0");
    }

    actualiser();

    intervalle = setInterval(actualiser, 1000);
}
