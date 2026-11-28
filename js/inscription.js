
/* ==========================================
   PASSERELLE TECH KÉDOUGOU
   Gestion des demandes de participation
   Connexion Supabase
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector("[data-inscription-form]");

    if (!form) return;

    const status = form.querySelector(".form-status");
    const submitButton = form.querySelector('button[type="submit"]');

    const afficherMessage = (message, type) => {
        if (!status) return;

        status.textContent = message;
        status.className = `form-status ${type}`;
    };

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (!window.ptkSupabase) {
            afficherMessage(
                "Le service est momentanément indisponible. Veuillez réessayer plus tard.",
                "error"
            );
            return;
        }

        const nom = form.elements["nom"].value.trim();
        const email = form.elements["email"].value.trim();
        const interet = form.elements["interet"].value;
        const message = form.elements["message"].value.trim();

        const interetsAutorises = [
            "formation",
            "camp",
            "benevolat",
            "adhesion",
            "partenariat",
            "projet",
            "autre"
        ];

        if (nom.length < 2 || nom.length > 100) {
            afficherMessage(
                "Le nom doit contenir entre 2 et 100 caractères.",
                "error"
            );
            return;
        }

        if (email.length < 5 || email.length > 254) {
            afficherMessage(
                "Veuillez saisir une adresse e-mail valide.",
                "error"
            );
            return;
        }

        if (!interetsAutorises.includes(interet)) {
            afficherMessage(
                "Veuillez sélectionner un type de participation valide.",
                "error"
            );
            return;
        }

        if (message.length < 10 || message.length > 3000) {
            afficherMessage(
                "Votre message doit contenir entre 10 et 3 000 caractères.",
                "error"
            );
            return;
        }

        const texteInitial = submitButton
            ? submitButton.textContent
            : "";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Envoi en cours...";
        }

        afficherMessage(
            "Transmission de votre demande...",
            "loading"
        );

        try {

            const { error } = await window.ptkSupabase
                .from("demandes_participation")
                .insert({
                    nom,
                    email,
                    interet,
                    message
                });

            if (error) {
                throw error;
            }

            afficherMessage(
                "Votre demande a bien été transmise à Passerelle Tech Kédougou. Merci pour votre intérêt !",
                "success"
            );

            form.reset();

        } catch (error) {

            console.error(
                "Erreur lors de l'enregistrement de la demande :",
                error
            );

            afficherMessage(
                "Votre demande n'a pas pu être envoyée. Veuillez réessayer plus tard.",
                "error"
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = texteInitial;
            }

        }

    });

});
