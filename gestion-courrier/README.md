# CourriTrack — Gestion du courrier interne

Application de démonstration de gestion et de suivi du courrier interne d'une entreprise,
organisée en **directions** et **services** (chaque service est rattaché à une direction).
Le concept s'inspire des plateformes de circulation du courrier administratif :
circuit de validation séquentiel, références officielles, ampliations, confidentialité
et traçabilité complète de bout en bout.

## Fonctionnalités

### Enregistrement et identification
- Courriers **arrivée** et **départ**, avec référence interne automatique
  (`ARR-2026-0001`) et **numéro officiel** (`N°0001/2026/DG/COUR`).
- Objet, expéditeur/destinataire, nature, priorité (basse → urgente), échéance, résumé.
- **Tâches prédéfinies** demandées au destinataire : Pour visa, Pour avis,
  Pour traitement, Pour information, Pour suite à donner, Pour classement.
- **Confidentialité** : normal, restreint, confidentiel (badge visible partout).
- **De la part de** : interne (un agent) ou externe (nom + fonction).
- **Réponse attendue** : marquage explicite des courriers nécessitant une réponse.
- **Réponses liées** : répondre à un courrier crée un courrier départ relié (fil visible
  sur les deux fiches).

### Circuit de validation et diffusion
- **Circuit séquentiel multi-étapes** : à l'enregistrement, on peut définir un parcours
  (service + tâche par étape, ex. Informatique « Pour avis » → Budget « Pour suite à donner »).
  Chaque étape passe par *en attente → à traiter → validée/rejetée* ; la validation
  fait avancer le courrier, la complétion de toutes les étapes le marque **Traité**,
  un rejet le **retourne** à l'expéditeur.
- **Visualisation du parcours** (stepper par étape avec auteur, date et note).
- **Copies pour information (ampliation)** : envoi à d'autres services, avec suivi
  de consultation de chaque copie.
- **Accusé de consultation** : l'ouverture d'un courrier affecté par le service
  destinataire est tracée (statut Consulté).
- **Retour à l'expéditeur** : action dédiée avec motif, tracée dans l'historique.

### Suivi et traçabilité
- Historique horodaté de **chaque action** : création, affectation, consultation,
  changement de statut, validation/rejet d'étape, relance, commentaire, pièce jointe,
  retour, clôture — avec l'auteur.
- Statuts : Enregistré → Affecté → Consulté → En cours → Traité → Clôturé (+ Retourné).
- **Alertes de retard** dès que l'échéance est dépassée, avec **relances** vers le service.
- Pièces jointes simulées, commentaires intégrés à l'historique.

### Pilotage
- **Tableau de bord** : indicateurs (en cours, en retard, urgents, clôturés),
  répartition par direction et par statut, échéances prioritaires, derniers mouvements.
- **Recherche et filtres** : onglets arrivée/départ, statut (dont retard), direction,
  priorité, confidentialité, recherche plein texte (n° officiel, référence, objet…).
- **Notifications** internes (cloche dans la barre supérieure).
- **Impression de la fiche courrier** (références, circuit et historique inclus).
- **Rôles** : administrateur (tout + gestion des directions/services),
  bureau d'ordre (enregistrement, affectation, relances, retours, clôture),
  agent de service (traitement et validation des étapes de son service).

## Lancer l'application

```bash
cd gestion-courrier
npm install
npm run dev
```

Puis ouvrir http://localhost:5173.

Les données sont persistées dans le navigateur (localStorage). Le bouton
« Réinitialiser la démo » dans la barre latérale restaure le jeu de données initial.

> Les pièces jointes sont simulées (nom + taille fictifs) : aucune donnée n'est envoyée
> sur un serveur. L'application est un front autonome, prêt à être branché sur une API réelle
> (le modèle de données reprend les concepts d'un backend type Convex : circuits, transmissions,
> journal d'événements).

## Stack

React 18 + TypeScript + Vite, sans dépendance UI externe (CSS maison).
