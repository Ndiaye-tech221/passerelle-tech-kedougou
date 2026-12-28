
/* ==========================================
   PASSERELLE TECH KÉDOUGOU
   Gestion du formulaire de contact avec Supabase
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector("[data-contact-form]");

    // Ne rien faire si le formulaire n'existe pas sur la page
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

        // Vérification des champs obligatoires
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Vérification de la connexion Supabase
        if (!window.ptkSupabase) {
            afficherMessage(
                "Le service d'envoi est momentanément indisponible. Veuillez réessayer plus tard.",
                "error"
            );
            return;
        }

        const nom = form.elements["nom"].value.trim();
        const email = form.elements["email"].value.trim();
        const sujet = form.elements["sujet"].value.trim();
        const message = form.elements["message"].value.trim();

        // Vérification des longueurs autorisées
        if (nom.length < 2 || nom.length > 100) {
            afficherMessage("Le nom doit contenir entre 2 et 100 caractères.", "error");
            return;
        }

        if (email.length < 5 || email.length > 254) {
            afficherMessage("Veuillez saisir une adresse e-mail valide.", "error");
            return;
        }

        if (sujet.length < 3 || sujet.length > 150) {
            afficherMessage("Le sujet doit contenir entre 3 et 150 caractères.", "error");
            return;
        }

        if (message.length < 10 || message.length > 5000) {
            afficherMessage("Le message doit contenir entre 10 et 5 000 caractères.", "error");
            return;
        }

        // Protection contre les doubles clics
        const texteInitial = submitButton
            ? submitButton.textContent
            : "";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Envoi en cours...";
        }

        afficherMessage("Transmission de votre message...", "loading");

        try {

            const { error } = await window.ptkSupabase
                .from("messages_contact")
                .insert({
                    nom: nom,
                    email: email,
                    sujet: sujet,
                    message: message
                });

            if (error) {
                throw error;
            }

            // Confirmation uniquement après un enregistrement réussi
            afficherMessage(
                "Votre message a bien été envoyé à PTK. Nous vous répondrons dès que possible.",
                "success"
            );

            form.reset();

        } catch (error) {

            console.error("Erreur lors de l'envoi du message :", error);

            afficherMessage(
                "Impossible d'envoyer votre message pour le moment. Veuillez réessayer plus tard.",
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
