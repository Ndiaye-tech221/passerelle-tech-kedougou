
(() => {
    "use strict";

    const clientPTK = window.ptkSupabase;

    // =====================================================
    // OUTILS
    // =====================================================

    function creerElement(tag, className, texte) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (texte !== undefined) element.textContent = texte;

        return element;
    }

    function formaterDate(date) {
        if (!date) return "Non précisée";

        const parties = date.split("-");

        if (parties.length !== 3) return date;

        const valeur = new Date(
            Number(parties[0]),
            Number(parties[1]) - 1,
            Number(parties[2])
        );

        return valeur.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formaterPrix(prix) {
        if (prix === null || prix === undefined) {
            return "À préciser";
        }

        return new Intl.NumberFormat("fr-FR").format(prix) + " FCFA";
    }

    function obtenirDateLocale() {
        const maintenant = new Date();

        const annee = maintenant.getFullYear();
        const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
        const jour = String(maintenant.getDate()).padStart(2, "0");

        return `${annee}-${mois}-${jour}`;
    }

    // =====================================================
    // 1. PRÉSENTATION
    // =====================================================

    async function chargerPresentationNumerique() {
        const presentation = document.getElementById(
            "numerique-presentation"
        );

        if (!presentation || !clientPTK) return;

        const { data, error } = await clientPTK
            .from("contenus_pages")
            .select("contenu")
            .eq("page", "formations_numeriques")
            .eq("cle", "numerique_presentation")
            .eq("est_publie", true)
            .maybeSingle();

        if (error) {
            console.error("Erreur de présentation :", error);
            return;
        }

        if (data?.contenu) {
            presentation.textContent = data.contenu;
        }
    }

    // =====================================================
    // 2. OBJECTIFS ET DOMAINES
    // =====================================================

    function creerCarteNumerique(element, type, index) {
        const carte = creerElement(
            "article",
            type === "domaine" ? "card module-card" : "card"
        );

        const icone = creerElement(
            "span",
            type === "domaine" ? "module-icon" : "card-icon",
            element.icone || String(index + 1).padStart(2, "0")
        );

        icone.setAttribute("aria-hidden", "true");

        const titre = creerElement("h3", "", element.titre || "");
        const description = creerElement(
            "p",
            "",
            element.description || ""
        );

        carte.append(icone, titre, description);

        return carte;
    }

    async function chargerElementsNumeriques() {
        if (!clientPTK) return;

        const { data, error } = await clientPTK
            .from("elements_programme")
            .select("programme,type_element,titre,description,icone,ordre")
            .eq("programme", "formation_numerique")
            .eq("est_publie", true)
            .order("ordre", { ascending: true });

        if (error) {
            console.error("Erreur des éléments numériques :", error);
            return;
        }

        if (!data || data.length === 0) return;

        const zones = {
            objectif: document.getElementById("numerique-objectifs"),
            domaine: document.getElementById("numerique-domaines")
        };

        const categories = {
            objectif: [],
            domaine: []
        };

        data.forEach(element => {
            if (categories[element.type_element]) {
                categories[element.type_element].push(element);
            }
        });

        Object.keys(categories).forEach(type => {
            const zone = zones[type];
            const elements = categories[type];

            if (!zone || elements.length === 0) return;

            zone.replaceChildren();

            elements.forEach((element, index) => {
                zone.appendChild(
                    creerCarteNumerique(element, type, index)
                );
            });
        });
    }

    // =====================================================
    // 3. ÉTAT DES INSCRIPTIONS
    // =====================================================

    function obtenirStatutInscription(formation) {
        const aujourdHui = obtenirDateLocale();

        if (
            formation.statut_activite === "terminee" ||
            formation.statut_activite === "annulee"
        ) {
            return {
                texte: formation.statut_activite === "annulee"
                    ? "Formation annulée"
                    : "Formation terminée",
                ouverte: false
            };
        }

        if (formation.statut_inscriptions === "fermees") {
            return {
                texte: "Inscriptions clôturées",
                ouverte: false
            };
        }

        if (formation.statut_inscriptions !== "ouvertes") {
            return {
                texte: "Inscriptions non ouvertes",
                ouverte: false
            };
        }

        const ouverture = formation.date_ouverture_inscriptions;
        const cloture = formation.date_cloture_inscriptions;

        // Pas d'ouverture sans dates précises.
        if (!ouverture || !cloture) {
            return {
                texte: "Inscriptions non ouvertes",
                ouverte: false
            };
        }

        if (aujourdHui < ouverture) {
            return {
                texte: "Ouverture prévue le " + formaterDate(ouverture),
                ouverte: false
            };
        }

        if (aujourdHui > cloture) {
            return {
                texte: "Inscriptions clôturées",
                ouverte: false
            };
        }

        return {
            texte: "Inscriptions ouvertes",
            ouverte: true
        };
    }

    // =====================================================
    // 4. CRÉER UNE FICHE DE FORMATION
    // =====================================================

    function creerCarteFormation(formation) {
        const carte = creerElement("article", "card");

        const statut = obtenirStatutInscription(formation);

        const entete = creerElement("div", "course-card-header");

        const titre = creerElement(
            "h3",
            "",
            formation.nom || "Formation numérique"
        );

        const badge = creerElement(
            "span",
            statut.ouverte
                ? "availability-badge"
                : "availability-badge availability-badge-muted",
            statut.texte
        );

        entete.append(titre, badge);

        const description = creerElement(
            "p",
            "",
            formation.description || "Présentation à venir."
        );

        const informations = creerElement("dl", "program-facts course-facts");

        const donnees = [
            ["Début", formaterDate(formation.date_debut)],
            ["Fin", formaterDate(formation.date_fin)],
            ["Tarif", formaterPrix(formation.prix_cfa)],
            [
                "Places prévues",
                formation.nombre_places === null ||
                formation.nombre_places === undefined
                    ? "À préciser"
                    : String(formation.nombre_places)
            ]
        ];

        donnees.forEach(([libelle, valeur]) => {
            const ligne = document.createElement("div");

            ligne.append(
                creerElement("dt", "", libelle),
                creerElement("dd", "", valeur)
            );

            informations.appendChild(ligne);
        });

        const action = document.createElement("a");
        action.className = "btn btn-secondary";
        action.href = "Contact.html";
        action.textContent = "Contacter PTK";

        carte.append(
            entete,
            description,
            informations,
            action
        );

        return carte;
    }

    // =====================================================
    // 5. CHARGER LES FORMATIONS PUBLIÉES
    // =====================================================

    async function chargerFormationsNumeriques() {
        if (!clientPTK) {
            console.error("Connexion Supabase introuvable.");
            return;
        }

        const section = document.getElementById("inscriptions");

        if (!section) return;

        const panneauStatique = section.querySelector(
            ".registration-panel"
        );

        const { data, error } = await clientPTK
            .from("formations")
            .select(`
                id,
                nom,
                description,
                type,
                prix_cfa,
                date_debut,
                date_fin,
                date_ouverture_inscriptions,
                date_cloture_inscriptions,
                nombre_places,
                statut_activite,
                statut_inscriptions,
                est_publiee
            `)
            .eq("type", "formation_numerique")
            .eq("est_publiee", true)
            .order("created_at", { ascending: false });

        if (error) {
            console.error(
                "Erreur de chargement des formations programmées :",
                error
            );
            return;
        }

        if (!data || data.length === 0) {
            console.log("Aucune formation numérique publiée.");
            return;
        }

        const liste = creerElement("div", "grid-3");
        liste.id = "numerique-sessions-dynamiques";

        data.forEach(formation => {
            liste.appendChild(creerCarteFormation(formation));
        });

        const titre = creerElement("h3", "", "Sessions programmées");
        titre.className = "dynamic-sessions-title";

        const introduction = creerElement(
            "p",
            "",
            "Retrouvez ci-dessous les formations numériques officiellement publiées par PTK."
        );

        const bloc = creerElement("div", "dynamic-sessions");
        bloc.append(titre, introduction, liste);

        if (panneauStatique) {
            panneauStatique.hidden = true;
            panneauStatique.before(bloc);
        } else {
            section.querySelector(".container")?.appendChild(bloc);
        }

        console.log(
            data.length + " formation(s) numérique(s) publiée(s)."
        );
    }

    // =====================================================
    // 6. LANCEMENT
    // =====================================================

    async function chargerContenuNumerique() {
        if (!clientPTK) {
            console.error("Configuration Supabase indisponible.");
            return;
        }

        await Promise.all([
            chargerPresentationNumerique(),
            chargerElementsNumeriques(),
            chargerFormationsNumeriques()
        ]);
    }

    document.addEventListener(
        "DOMContentLoaded",
        chargerContenuNumerique
    );

})();
