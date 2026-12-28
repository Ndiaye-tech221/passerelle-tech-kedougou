
/* =====================================================
   PASSERELLE TECH KÉDOUGOU
   Candidature au Camp technologique
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // -------------------------------------------------
    // 1. ÉLÉMENTS PRINCIPAUX
    // -------------------------------------------------

    const supabase = window.ptkSupabase;

    const loading = document.getElementById("camp-loading");
    const unavailable = document.getElementById("camp-unavailable");
    const unavailableMessage = document.getElementById("camp-unavailable-message");
    const wrapper = document.getElementById("application-wrapper");
    const success = document.getElementById("application-success");

    const form = document.getElementById("candidature-form");
    const campIdInput = document.getElementById("camp-id");

    const previousButton = document.getElementById("previous-step");
    const nextButton = document.getElementById("next-step");
    const submitButton = document.getElementById("submit-application");

    const stepCounter = document.getElementById("step-counter");
    const stepPercent = document.getElementById("step-percent");
    const progressFill = document.getElementById("progress-fill");

    const errorBox = document.getElementById("application-error");

    const photoInput = document.getElementById("photo");
    const photoPreview = document.getElementById("photo-preview-image");
    const photoPlaceholder = document.getElementById("photo-placeholder");
    const removePhotoButton = document.getElementById("remove-photo");

    const experienceGroup = document.getElementById("experience-description-group");
    const experienceDescription = document.getElementById("experience-description");

    const motivationInput = document.getElementById("motivation");
    const motivationCount = document.getElementById("motivation-count");

    const summary = document.getElementById("application-summary");

    const steps = Array.from(document.querySelectorAll(".application-step"));
    const stepLabels = Array.from(document.querySelectorAll(".step-label"));

    const TOTAL_STEPS = 5;
    const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

    const ALLOWED_PHOTO_TYPES = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let currentStep = 1;
    let camp = null;
    let photoPreviewUrl = null;
    let isSubmitting = false;


    // -------------------------------------------------
    // 2. OUTILS
    // -------------------------------------------------

    function afficherErreur(message) {
        errorBox.textContent = message;
        errorBox.hidden = false;

        errorBox.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function masquerErreur() {
        errorBox.textContent = "";
        errorBox.hidden = true;
    }

    function obtenirDateDakar() {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Africa/Dakar",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const values = {};

        parts.forEach(part => {
            values[part.type] = part.value;
        });

        return `${values.year}-${values.month}-${values.day}`;
    }

    function echapperHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return replacements[character];
        });
    }

    function valeur(id) {
        const element = document.getElementById(id);
        return element ? element.value.trim() : "";
    }

    function calculerAge(dateNaissance, dateReference) {
        if (!dateNaissance || !dateReference) return NaN;

        const naissance = dateNaissance.split("-").map(Number);
        const reference = dateReference.split("-").map(Number);

        if (
            naissance.length !== 3 ||
            reference.length !== 3 ||
            naissance.some(Number.isNaN) ||
            reference.some(Number.isNaN)
        ) {
            return NaN;
        }

        const [anneeNaissance, moisNaissance, jourNaissance] = naissance;
        const [anneeReference, moisReference, jourReference] = reference;

        let age = anneeReference - anneeNaissance;

        if (
            moisReference < moisNaissance ||
            (
                moisReference === moisNaissance &&
                jourReference < jourNaissance
            )
        ) {
            age--;
        }

        return age;
    }

    function formaterDate(date) {
        if (!date) return "Non renseignée";

        const parts = date.split("-");

        if (parts.length !== 3) return date;

        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function obtenirExperience() {
        const selected = document.querySelector(
            'input[name="a_experience_numerique"]:checked'
        );

        return selected ? selected.value === "oui" : null;
    }

    function obtenirPhoto() {
        return photoInput.files && photoInput.files[0]
            ? photoInput.files[0]
            : null;
    }


    // -------------------------------------------------
    // 3. CHARGEMENT DU CAMP OUVERT
    // -------------------------------------------------

    async function chargerCampOuvert() {
        if (!supabase) {
            afficherIndisponibilite(
                "La connexion au service de candidature n'est pas disponible. Réessaie ultérieurement."
            );
            return;
        }

        const aujourdHui = obtenirDateDakar();

        const { data, error } = await supabase
            .from("formations")
            .select(`
                id,
                nom,
                date_debut,
                date_fin,
                date_ouverture_inscriptions,
                date_cloture_inscriptions,
                statut_inscriptions,
                est_publiee,
                type
            `)
            .eq("type", "camp_technologique")
            .eq("est_publiee", true)
            .eq("statut_inscriptions", "ouvertes")
            .lte("date_ouverture_inscriptions", aujourdHui)
            .gte("date_cloture_inscriptions", aujourdHui)
            .gte("date_debut", aujourdHui)
            .order("date_debut", { ascending: true })
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Erreur de chargement du Camp :", error);

            afficherIndisponibilite(
                "Impossible de vérifier les candidatures pour le moment. Merci de réessayer plus tard."
            );

            return;
        }

        if (!data) {
            afficherIndisponibilite(
                "Aucun Camp technologique n'est actuellement ouvert aux candidatures. Consulte la page du Camp pour suivre les prochaines annonces."
            );

            return;
        }

        camp = data;
        campIdInput.value = String(camp.id);

        loading.hidden = true;
        unavailable.hidden = true;
        wrapper.hidden = false;

        console.log("Camp disponible :", camp.nom);
    }

    function afficherIndisponibilite(message) {
        loading.hidden = true;
        wrapper.hidden = true;
        unavailable.hidden = false;
        unavailableMessage.textContent = message;
    }


    // -------------------------------------------------
    // 4. GESTION DES ÉTAPES
    // -------------------------------------------------

    function afficherEtape(numero) {
        currentStep = numero;

        steps.forEach(step => {
            const active = Number(step.dataset.step) === numero;
            step.classList.toggle("active", active);
        });

        stepLabels.forEach(label => {
            const labelStep = Number(label.dataset.stepLabel);

            label.classList.toggle("active", labelStep === numero);
            label.classList.toggle("completed", labelStep < numero);
        });

        const percentage = Math.round((numero / TOTAL_STEPS) * 100);

        stepCounter.textContent = `Étape ${numero} sur ${TOTAL_STEPS}`;
        stepPercent.textContent = `${percentage} %`;
        progressFill.style.width = `${percentage}%`;

        previousButton.hidden = numero === 1;
        nextButton.hidden = numero === TOTAL_STEPS;
        submitButton.hidden = numero !== TOTAL_STEPS;

        masquerErreur();

        if (numero === TOTAL_STEPS) {
            construireRecapitulatif();
        }

        const formTop =
            wrapper.getBoundingClientRect().top + window.scrollY - 100;

        window.scrollTo({
            top: formTop,
            behavior: "smooth"
        });
    }


    // -------------------------------------------------
    // 5. VALIDATION DE LA PHOTO
    // -------------------------------------------------

    function validerPhoto() {
        const file = obtenirPhoto();

        if (!file) {
            return "Tu dois ajouter une photo récente pour continuer.";
        }

        if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
            return "Format de photo non accepté. Utilise JPG, PNG ou WEBP.";
        }

        if (file.size > MAX_PHOTO_SIZE) {
            return "Ta photo dépasse la limite de 5 Mo.";
        }

        return null;
    }

    photoInput.addEventListener("change", () => {
        masquerErreur();

        const file = obtenirPhoto();

        if (!file) return;

        const erreur = validerPhoto();

        if (erreur) {
            photoInput.value = "";
            photoPreview.hidden = true;
            photoPlaceholder.hidden = false;
            removePhotoButton.hidden = true;

            if (photoPreviewUrl) {
                URL.revokeObjectURL(photoPreviewUrl);
                photoPreviewUrl = null;
            }

            afficherErreur(erreur);
            return;
        }

        if (photoPreviewUrl) {
            URL.revokeObjectURL(photoPreviewUrl);
        }

        photoPreviewUrl = URL.createObjectURL(file);

        photoPreview.src = photoPreviewUrl;
        photoPreview.hidden = false;
        photoPlaceholder.hidden = true;
        removePhotoButton.hidden = false;
    });

    removePhotoButton.addEventListener("click", () => {
        photoInput.value = "";
        photoPreview.removeAttribute("src");
        photoPreview.hidden = true;
        photoPlaceholder.hidden = false;
        removePhotoButton.hidden = true;

        if (photoPreviewUrl) {
            URL.revokeObjectURL(photoPreviewUrl);
            photoPreviewUrl = null;
        }

        masquerErreur();
    });


    // -------------------------------------------------
    // 6. EXPÉRIENCE NUMÉRIQUE
    // -------------------------------------------------

    document.querySelectorAll(
        'input[name="a_experience_numerique"]'
    ).forEach(radio => {
        radio.addEventListener("change", () => {
            const experience = obtenirExperience();

            experienceGroup.hidden = !experience;
            experienceDescription.required = experience;

            if (!experience) {
                experienceDescription.value = "";
                experienceDescription.classList.remove("field-invalid");
            }
        });
    });


    // -------------------------------------------------
    // 7. COMPTEUR DE MOTIVATION
    // -------------------------------------------------

    motivationInput.addEventListener("input", () => {
        motivationCount.textContent = motivationInput.value.length;
    });


    // -------------------------------------------------
    // 8. VALIDATION DES ÉTAPES
    // -------------------------------------------------

    function nettoyerChampsInvalides() {
        document.querySelectorAll(".field-invalid").forEach(field => {
            field.classList.remove("field-invalid");
        });
    }

    function marquerInvalide(field) {
        if (!field) return;

        field.classList.add("field-invalid");
    }

    function validerEtape(numero) {
        masquerErreur();
        nettoyerChampsInvalides();

        let erreur = null;
        let premierChampInvalide = null;

        function invalider(message, field) {
            if (!erreur) {
                erreur = message;
                premierChampInvalide = field;
            }

            marquerInvalide(field);
        }

        if (numero === 1) {
            if (valeur("prenom").length < 2) {
                invalider(
                    "Ton prénom doit contenir au moins 2 caractères.",
                    document.getElementById("prenom")
                );
            }

            if (valeur("nom").length < 2) {
                invalider(
                    "Ton nom doit contenir au moins 2 caractères.",
                    document.getElementById("nom")
                );
            }

            const naissance = valeur("date-naissance");

            if (!naissance) {
                invalider(
                    "Indique ta date de naissance.",
                    document.getElementById("date-naissance")
                );
            } else if (!camp || naissance >= camp.date_debut) {
                invalider(
                    "Ta date de naissance doit être antérieure à la date de début du Camp.",
                    document.getElementById("date-naissance")
                );
            } else {
                const age = calculerAge(naissance, camp.date_debut);

                if (!Number.isFinite(age) || age < 15 || age > 27) {
                    invalider(
                        "Le Camp est réservé aux candidats âgés de 15 à 27 ans à sa date de début.",
                        document.getElementById("date-naissance")
                    );
                }
            }

            const erreurPhoto = validerPhoto();

            if (erreurPhoto) {
                invalider(erreurPhoto, photoInput);
            }
        }

        if (numero === 2) {
            const telephone = valeur("telephone");
            const email = valeur("email");
            const localite = valeur("localite");

            if (telephone.length < 8) {
                invalider(
                    "Vérifie ton numéro de téléphone.",
                    document.getElementById("telephone")
                );
            }

            const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

            if (!emailValide) {
                invalider(
                    "Saisis une adresse e-mail valide.",
                    document.getElementById("email")
                );
            }

            if (localite.length < 2) {
                invalider(
                    "Indique ta ville ou ta localité.",
                    document.getElementById("localite")
                );
            }
        }

        if (numero === 3) {
            if (!valeur("niveau-etudes")) {
                invalider(
                    "Sélectionne ton niveau d'études actuel.",
                    document.getElementById("niveau-etudes")
                );
            }

            if (!valeur("dernier-diplome")) {
                invalider(
                    "Sélectionne ton dernier diplôme obtenu.",
                    document.getElementById("dernier-diplome")
                );
            }
        }

        if (numero === 4) {
            const experience = obtenirExperience();

            if (experience === null) {
                invalider(
                    "Indique si tu as déjà une expérience dans le numérique.",
                    document.querySelector('input[name="a_experience_numerique"]')
                );
            }

            if (
                experience === true &&
                experienceDescription.value.trim().length < 10
            ) {
                invalider(
                    "Décris ton expérience numérique en au moins 10 caractères.",
                    experienceDescription
                );
            }

            if (valeur("motivation").length === 0) {
                invalider(
                    "Explique pourquoi tu souhaites participer au Camp.",
                    motivationInput
                );
            }
        }

        if (numero === 5) {
            const exactitude = document.getElementById("declaration-exactitude");
            const engagement = document.getElementById("engagement-reglement");

            if (!exactitude.checked) {
                invalider(
                    "Tu dois confirmer l'exactitude des informations fournies.",
                    exactitude
                );
            }

            if (!engagement.checked) {
                invalider(
                    "Tu dois accepter l'engagement relatif au règlement du Camp.",
                    engagement
                );
            }
        }

        if (erreur) {
            afficherErreur(erreur);

            if (
                premierChampInvalide &&
                premierChampInvalide.type !== "radio"
            ) {
                premierChampInvalide.focus({
                    preventScroll: true
                });
            }

            return false;
        }

        return true;
    }


    // -------------------------------------------------
    // 9. RÉCAPITULATIF
    // -------------------------------------------------

    function creerLigne(label, value, fullWidth = false) {
        return `
            <div class="summary-item ${fullWidth ? "full-width" : ""}">
                <small>${echapperHTML(label)}</small>
                <strong>${echapperHTML(value || "Non renseigné")}</strong>
            </div>
        `;
    }

    function construireRecapitulatif() {
        const file = obtenirPhoto();
        const experience = obtenirExperience();

        const photoHTML = photoPreviewUrl
            ? `
                <div class="summary-photo">
                    <img src="${photoPreviewUrl}" alt="Photo de candidature">
                    <strong>${echapperHTML(file ? file.name : "Photo sélectionnée")}</strong>
                </div>
            `
            : "Aucune photo";

        summary.innerHTML = `
            <div class="summary-section">
                <div class="summary-section-header">
                    <h4>01 — Identité</h4>
                    <button type="button" class="summary-edit-button" data-edit-step="1">
                        Modifier
                    </button>
                </div>

                <div class="summary-grid">
                    ${creerLigne("Prénom(s)", valeur("prenom"))}
                    ${creerLigne("Nom", valeur("nom"))}
                    ${creerLigne("Date de naissance", formaterDate(valeur("date-naissance")))}
                    <div class="summary-item full-width">
                        <small>Photo</small>
                        ${photoHTML}
                    </div>
                </div>
            </div>

            <div class="summary-section">
                <div class="summary-section-header">
                    <h4>02 — Coordonnées</h4>
                    <button type="button" class="summary-edit-button" data-edit-step="2">
                        Modifier
                    </button>
                </div>

                <div class="summary-grid">
                    ${creerLigne("Téléphone", valeur("telephone"))}
                    ${creerLigne("E-mail", valeur("email"))}
                    ${creerLigne("Ville ou localité", valeur("localite"), true)}
                </div>
            </div>

            <div class="summary-section">
                <div class="summary-section-header">
                    <h4>03 — Parcours scolaire</h4>
                    <button type="button" class="summary-edit-button" data-edit-step="3">
                        Modifier
                    </button>
                </div>

                <div class="summary-grid">
                    ${creerLigne("Niveau actuel", valeur("niveau-etudes"), true)}
                    ${creerLigne("Dernier diplôme", valeur("dernier-diplome"), true)}
                    ${creerLigne("Établissement", valeur("etablissement"))}
                    ${creerLigne("Filière ou spécialité", valeur("specialite"))}
                </div>
            </div>

            <div class="summary-section">
                <div class="summary-section-header">
                    <h4>04 — Expérience et motivation</h4>
                    <button type="button" class="summary-edit-button" data-edit-step="4">
                        Modifier
                    </button>
                </div>

                <div class="summary-grid">
                    ${creerLigne(
                        "Expérience numérique",
                        experience === null ? "Non renseigné" : experience ? "Oui" : "Non",
                        true
                    )}

                    ${experience
                        ? creerLigne(
                            "Description de l'expérience",
                            valeur("experience-description"),
                            true
                        )
                        : ""
                    }

                    ${creerLigne("Motivation", valeur("motivation"), true)}
                </div>
            </div>
        `;
    }

    summary.addEventListener("click", event => {
        const button = event.target.closest("[data-edit-step]");

        if (!button) return;

        afficherEtape(Number(button.dataset.editStep));
    });


    // -------------------------------------------------
    // 10. BOUTONS DE NAVIGATION
    // -------------------------------------------------

    nextButton.addEventListener("click", () => {
        if (!validerEtape(currentStep)) return;

        if (currentStep < TOTAL_STEPS) {
            afficherEtape(currentStep + 1);
        }
    });

    previousButton.addEventListener("click", () => {
        if (currentStep > 1) {
            afficherEtape(currentStep - 1);
        }
    });


    // -------------------------------------------------
    // 11. PRÉPARATION DES DONNÉES
    // -------------------------------------------------

    function preparerCandidature(photoPath) {
        const experience = obtenirExperience();

        return {
            camp_id: Number(camp.id),

            prenom: valeur("prenom"),
            nom: valeur("nom"),
            date_naissance: valeur("date-naissance"),

            photo_path: photoPath,

            telephone: valeur("telephone"),
            email: valeur("email").toLowerCase(),
            localite: valeur("localite"),

            niveau_etudes: valeur("niveau-etudes"),
            dernier_diplome: valeur("dernier-diplome"),

            etablissement: valeur("etablissement") || null,
            specialite: valeur("specialite") || null,

            a_experience_numerique: experience,

            experience_description: experience
                ? valeur("experience-description")
                : null,

            motivation: valeur("motivation"),

            declaration_exactitude:
                document.getElementById("declaration-exactitude").checked,

            engagement_reglement:
                document.getElementById("engagement-reglement").checked
        };
    }


    // -------------------------------------------------
    // 12. ENVOI DE LA CANDIDATURE
    // -------------------------------------------------

    async function envoyerCandidature(event) {
        event.preventDefault();

        if (isSubmitting) return;

        for (let numero = 1; numero <= 4; numero++) {
            if (!validerEtape(numero)) {
                const messageErreur = errorBox.textContent;

                afficherEtape(numero);
                afficherErreur(messageErreur);

                return;
            }
        }

        if (!validerEtape(5)) return;

        if (!camp) {
            afficherErreur(
                "Le Camp n'est plus disponible. Actualise la page avant de réessayer."
            );
            return;
        }

        const photo = obtenirPhoto();

        if (!photo) {
            afficherEtape(1);
            afficherErreur("La photo est obligatoire.");
            return;
        }

        isSubmitting = true;

        submitButton.disabled = true;
        submitButton.textContent = "Transmission en cours...";

        nextButton.disabled = true;
        previousButton.disabled = true;

        masquerErreur();

        let photoPath = null;

        try {
            const aujourdHui = obtenirDateDakar();

            if (
                camp.date_ouverture_inscriptions > aujourdHui ||
                camp.date_cloture_inscriptions < aujourdHui ||
                camp.date_debut < aujourdHui ||
                camp.statut_inscriptions !== "ouvertes" ||
                camp.est_publiee !== true
            ) {
                throw new Error(
                    "Les candidatures pour ce Camp ne sont plus ouvertes."
                );
            }

            const age = calculerAge(
                valeur("date-naissance"),
                camp.date_debut
            );

            if (!Number.isFinite(age) || age < 15 || age > 27) {
                throw new Error(
                    "Ton âge ne correspond pas aux conditions de participation."
                );
            }

            const extensionParType = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp"
            };

            const extension = extensionParType[photo.type];

            if (!extension) {
                throw new Error("Le format de la photo est invalide.");
            }

            const nomFichier = crypto.randomUUID();

            photoPath = `${camp.id}/${nomFichier}.${extension}`;

            const { error: uploadError } = await supabase
                .storage
                .from("candidatures-camp")
                .upload(photoPath, photo, {
                    cacheControl: "3600",
                    upsert: false,
                    contentType: photo.type
                });

            if (uploadError) {
                console.error("Erreur photo :", uploadError);

                throw new Error(
                    "Impossible de transmettre ta photo. Vérifie ta connexion et réessaie."
                );
            }

            // Le statut et les informations techniques
            // sont désormais gérés par Supabase.
            const candidature = preparerCandidature(photoPath);

            const { error: insertError } = await supabase
                .from("candidatures_camp")
                .insert(candidature);

            if (insertError) {
                console.error("Erreur candidature :", insertError);

                if (insertError.code === "23505") {
                    throw new Error(
                        "Une candidature existe déjà avec cette adresse e-mail pour ce Camp."
                    );
                }

                if (
                    insertError.code === "42501" ||
                    insertError.code === "23514"
                ) {
                    throw new Error(
                        "La candidature n'a pas pu être acceptée. Vérifie les informations saisies et les conditions de participation."
                    );
                }

                throw new Error(
                    "Une erreur est survenue lors de l'enregistrement. Réessaie ultérieurement."
                );
            }

            wrapper.hidden = true;
            success.hidden = false;

            success.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            form.reset();

            if (photoPreviewUrl) {
                URL.revokeObjectURL(photoPreviewUrl);
                photoPreviewUrl = null;
            }

            console.log("Candidature enregistrée avec succès.");

        } catch (error) {
            console.error("Transmission impossible :", error);

            afficherErreur(
                error.message || "Une erreur inattendue est survenue."
            );

            submitButton.disabled = false;
            submitButton.textContent = "Envoyer ma candidature";

            nextButton.disabled = false;
            previousButton.disabled = false;

            isSubmitting = false;
        }
    }

    form.addEventListener("submit", envoyerCandidature);


    // -------------------------------------------------
    // 13. ANNÉE DU PIED DE PAGE
    // -------------------------------------------------

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // -------------------------------------------------
    // 14. INITIALISATION
    // -------------------------------------------------

    afficherEtape(1);
    chargerCampOuvert();

});
