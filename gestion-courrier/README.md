# CourriTrack — Gestion du courrier interne

Application de démonstration de gestion et de suivi du courrier interne d'une entreprise,
organisée en **directions** et **services** (chaque service est rattaché à une direction).

## Fonctionnalités

- **Enregistrement** des courriers arrivée et départ, avec référence automatique
  (`ARR-2026-0001`, `DEP-2026-0001`), objet, expéditeur/destinataire, nature, priorité,
  échéance de traitement et résumé.
- **Affectation** d'un courrier à une direction puis à un service.
- **Circuit de traitement** : Enregistré → Affecté → En cours → Traité → Clôturé.
- **Traçabilité complète** : historique horodaté de chaque action (création, affectation,
  changement de statut, relance, commentaire, pièce jointe, clôture) avec l'auteur.
- **Alertes de retard** : courrier en retard dès que l'échéance est dépassée, avec
  **relances** vers le service concerné.
- **Pièces jointes simulées** : ajout et consultation de pièces jointes.
- **Commentaires** sur un courrier, intégrés à l'historique.
- **Tableau de bord** : indicateurs (en cours, en retard, urgents, clôturés),
  répartition par direction et par statut, échéances prioritaires, derniers mouvements.
- **Recherche et filtres** : onglets arrivée/départ, statut, direction, priorité,
  recherche plein texte (référence, objet, expéditeur…).
- **Notifications** internes (cloche dans la barre supérieure).
- **Impression de la fiche courrier** (historique inclus) via le menu d'impression.
- **Rôles** : administrateur (tout + gestion des directions/services),
  bureau d'ordre (enregistrement, affectation, relances, clôture),
  agent de service (traitement des courriers de son service).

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
> sur un serveur. L'application est un front autonome, prêt à être branché sur une API réelle.

## Stack

React 18 + TypeScript + Vite, sans dépendance UI externe (CSS maison).
