import type { AppState, Mail, MailStatus, Priority, TimelineEvent } from '../types';
import { uid } from '../lib/utils';

const DAY = 86_400_000;

interface SeedMail {
  type: Mail['type'];
  subject: string;
  sender: string;
  recipient: string;
  direction: string;
  service: string;
  priority: Priority;
  nature: string;
  status: MailStatus;
  createdDaysAgo: number;
  dueInDays: number;
  relances?: number;
  summary?: string;
  attachments?: string[];
  events: Array<[number, TimelineEvent['type'], string, string]>;
}

export function buildSeed(): AppState {
  const now = Date.now();

  const directions = [
    { id: 'dir-dg', name: 'Direction Générale', code: 'DG' },
    { id: 'dir-rh', name: 'Direction des Ressources Humaines', code: 'RH' },
    { id: 'dir-fin', name: 'Direction Financière', code: 'FIN' },
    { id: 'dir-tech', name: 'Direction Technique', code: 'TEC' },
  ];

  const services = [
    { id: 'srv-dg-sec', name: 'Secrétariat Général', directionId: 'dir-dg' },
    { id: 'srv-dg-com', name: 'Communication', directionId: 'dir-dg' },
    { id: 'srv-rh-paie', name: 'Paie & Administration', directionId: 'dir-rh' },
    { id: 'srv-rh-rec', name: 'Recrutement', directionId: 'dir-rh' },
    { id: 'srv-fin-compta', name: 'Comptabilité', directionId: 'dir-fin' },
    { id: 'srv-fin-budget', name: 'Budget & Contrôle', directionId: 'dir-fin' },
    { id: 'srv-tech-info', name: 'Informatique', directionId: 'dir-tech' },
    { id: 'srv-tech-maint', name: 'Maintenance', directionId: 'dir-tech' },
  ];

  const users = [
    { id: 'u-admin', name: 'Awa Diop', role: 'admin' as const },
    { id: 'u-sec', name: 'Moussa Traoré', role: 'secretariat' as const },
    { id: 'u-rh', name: 'Fatou Ndiaye', role: 'agent' as const, directionId: 'dir-rh', serviceId: 'srv-rh-paie' },
    { id: 'u-fin', name: 'Ibrahima Sow', role: 'agent' as const, directionId: 'dir-fin', serviceId: 'srv-fin-compta' },
    { id: 'u-tech', name: 'Aïcha Bâ', role: 'agent' as const, directionId: 'dir-tech', serviceId: 'srv-tech-info' },
  ];

  const seeds: SeedMail[] = [
    {
      type: 'arrivee',
      subject: "Convocation à la réunion annuelle des directeurs",
      sender: 'Ministère de tutelle',
      recipient: 'Direction Générale',
      direction: 'dir-dg',
      service: 'srv-dg-sec',
      priority: 'urgente',
      nature: 'Administratif',
      status: 'en_cours',
      createdDaysAgo: 6,
      dueInDays: 2,
      summary: 'Réunion programmée le mois prochain, présence du directeur général requise.',
      events: [
        [-6, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-6, 'affectation', 'Moussa Traoré', 'Affecté à Direction Générale / Secrétariat Général'],
        [-4, 'statut', 'Moussa Traoré', 'Statut : Affecté → En cours'],
        [-2, 'commentaire', 'Awa Diop', 'Préparer l\'ordre du jour et la note de synthèse'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Facture SENELEC décembre à régler',
      sender: 'SENELEC',
      recipient: 'Direction Financière',
      direction: 'dir-fin',
      service: 'srv-fin-compta',
      priority: 'haute',
      nature: 'Facture',
      status: 'affecte',
      createdDaysAgo: 3,
      dueInDays: -1,
      relances: 1,
      events: [
        [-3, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-3, 'affectation', 'Moussa Traoré', 'Affecté à Direction Financière / Comptabilité'],
        [-1, 'relance', 'Moussa Traoré', 'Relance envoyée au service (délai dépassé)'],
      ],
    },
    {
      type: 'depart',
      subject: 'Réponse à la demande de stage — M. Fall',
      sender: 'Direction des Ressources Humaines',
      recipient: 'Cheikh Fall',
      direction: 'dir-rh',
      service: 'srv-rh-rec',
      priority: 'normale',
      nature: 'Administratif',
      status: 'traite',
      createdDaysAgo: 10,
      dueInDays: 12,
      events: [
        [-10, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-10, 'affectation', 'Moussa Traoré', 'Affecté à Direction des Ressources Humaines / Recrutement'],
        [-7, 'statut', 'Fatou Ndiaye', 'Statut : Affecté → En cours'],
        [-5, 'piece_jointe', 'Fatou Ndiaye', 'Pièce jointe ajoutée : attestation_stage.pdf'],
        [-4, 'statut', 'Fatou Ndiaye', 'Statut : En cours → Traité'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Demande d\'attestation de travail — Mme Sarr',
      sender: 'Aminata Sarr',
      recipient: 'Direction des Ressources Humaines',
      direction: 'dir-rh',
      service: 'srv-rh-paie',
      priority: 'normale',
      nature: 'Administratif',
      status: 'cloture',
      createdDaysAgo: 15,
      dueInDays: 10,
      summary: 'Attestation délivrée et remise en main propre.',
      events: [
        [-15, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-15, 'affectation', 'Moussa Traoré', 'Affecté à Direction des Ressources Humaines / Paie & Administration'],
        [-12, 'statut', 'Fatou Ndiaye', 'Statut : Affecté → En cours'],
        [-11, 'statut', 'Fatou Ndiaye', 'Statut : En cours → Traité'],
        [-10, 'cloture', 'Moussa Traoré', 'Courrier clôturé'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Appel d\'offres — fourniture de matériel informatique',
      sender: 'Agence des Technologies',
      recipient: 'Direction Technique',
      direction: 'dir-tech',
      service: 'srv-tech-info',
      priority: 'haute',
      nature: 'Contrat',
      status: 'en_cours',
      createdDaysAgo: 8,
      dueInDays: 5,
      summary: 'Dossier de consultation des entreprises à étudier avant réponse.',
      events: [
        [-8, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-8, 'affectation', 'Moussa Traoré', 'Affecté à Direction Technique / Informatique'],
        [-6, 'statut', 'Aïcha Bâ', 'Statut : Affecté → En cours'],
        [-3, 'commentaire', 'Aïcha Bâ', 'Analyse des 3 offres reçues en cours'],
      ],
    },
    {
      type: 'depart',
      subject: 'Transmission du budget prévisionnel 2026',
      sender: 'Direction Financière',
      recipient: 'Direction Générale',
      direction: 'dir-fin',
      service: 'srv-fin-budget',
      priority: 'urgente',
      nature: 'Administratif',
      status: 'enregistre',
      createdDaysAgo: 1,
      dueInDays: 3,
      events: [
        [-1, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Réclamation client — retard de livraison dossier n°412',
      sender: 'Société Ba & Fils',
      recipient: 'Direction Générale',
      direction: 'dir-dg',
      service: 'srv-dg-com',
      priority: 'haute',
      nature: 'Réclamation',
      status: 'en_cours',
      createdDaysAgo: 5,
      dueInDays: -2,
      relances: 2,
      events: [
        [-5, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-5, 'affectation', 'Moussa Traoré', 'Affecté à Direction Générale / Communication'],
        [-3, 'statut', 'Awa Diop', 'Statut : Affecté → En cours'],
        [-2, 'relance', 'Moussa Traoré', 'Relance envoyée au service (délai dépassé)'],
        [-1, 'relance', 'Moussa Traoré', 'Relance envoyée au service (délai dépassé)'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Note de service — nouvelles règles de télétravail',
      sender: 'Direction des Ressources Humaines',
      recipient: 'Ensemble du personnel',
      direction: 'dir-rh',
      service: 'srv-rh-paie',
      priority: 'basse',
      nature: 'Administratif',
      status: 'affecte',
      createdDaysAgo: 2,
      dueInDays: 7,
      events: [
        [-2, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-2, 'affectation', 'Moussa Traoré', 'Affecté à Direction des Ressources Humaines / Paie & Administration'],
      ],
    },
    {
      type: 'depart',
      subject: 'Commande de fournitures de bureau T3',
      sender: 'Direction Financière',
      recipient: 'Papeterie Horizon',
      direction: 'dir-fin',
      service: 'srv-fin-budget',
      priority: 'basse',
      nature: 'Facture',
      status: 'traite',
      createdDaysAgo: 12,
      dueInDays: 6,
      events: [
        [-12, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-12, 'affectation', 'Moussa Traoré', 'Affecté à Direction Financière / Budget & Contrôle'],
        [-9, 'statut', 'Ibrahima Sow', 'Statut : Affecté → En cours'],
        [-7, 'statut', 'Ibrahima Sow', 'Statut : En cours → Traité'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Demande de maintenance climatisation — bâtiment B',
      sender: 'Réception interne',
      recipient: 'Direction Technique',
      direction: 'dir-tech',
      service: 'srv-tech-maint',
      priority: 'normale',
      nature: 'Administratif',
      status: 'enregistre',
      createdDaysAgo: 0,
      dueInDays: 4,
      events: [
        [-0, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
      ],
    },
    {
      type: 'arrivee',
      subject: 'Avis de paiement — Impôts et Domaines',
      sender: 'Direction Générale des Impôts',
      recipient: 'Direction Financière',
      direction: 'dir-fin',
      service: 'srv-fin-compta',
      priority: 'urgente',
      nature: 'Facture',
      status: 'en_cours',
      createdDaysAgo: 4,
      dueInDays: 1,
      events: [
        [-4, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-4, 'affectation', 'Moussa Traoré', 'Affecté à Direction Financière / Comptabilité'],
        [-3, 'statut', 'Ibrahima Sow', 'Statut : Affecté → En cours'],
      ],
    },
    {
      type: 'depart',
      subject: 'Invitation à la cérémonie de remise des diplômes',
      sender: 'Secrétariat Général',
      recipient: 'Chambre de Commerce',
      direction: 'dir-dg',
      service: 'srv-dg-sec',
      priority: 'normale',
      nature: 'Administratif',
      status: 'cloture',
      createdDaysAgo: 20,
      dueInDays: 14,
      events: [
        [-20, 'creation', 'Moussa Traoré', 'Courrier enregistré au bureau d\'ordre'],
        [-20, 'affectation', 'Moussa Traoré', 'Affecté à Direction Générale / Secrétariat Général'],
        [-18, 'statut', 'Awa Diop', 'Statut : Affecté → En cours'],
        [-17, 'statut', 'Awa Diop', 'Statut : En cours → Traité'],
        [-16, 'cloture', 'Moussa Traoré', 'Courrier clôturé'],
      ],
    },
  ];

  const mails: Mail[] = [];
  const events: TimelineEvent[] = [];
  let seq = 1;

  for (const s of seeds) {
    const createdAt = new Date(now - s.createdDaysAgo * DAY).toISOString();
    const dueDate = new Date(now + s.dueInDays * DAY).toISOString();
    const reference = `${s.type === 'arrivee' ? 'ARR' : 'DEP'}-${new Date(now).getFullYear()}-${String(seq).padStart(4, '0')}`;
    seq += 1;
    const id = uid();
    const mail: Mail = {
      id,
      reference,
      type: s.type,
      subject: s.subject,
      sender: s.sender,
      recipient: s.recipient,
      directionId: s.direction,
      serviceId: s.service,
      priority: s.priority,
      nature: s.nature,
      status: s.status,
      createdAt,
      dueDate,
      closedAt: s.status === 'cloture' ? new Date(now - 8 * DAY).toISOString() : undefined,
      summary: s.summary,
      attachments: (s.attachments ?? []).map((name) => ({
        id: uid(),
        name,
        size: Math.floor(80_000 + Math.random() * 900_000),
        addedBy: 'Fatou Ndiaye',
        addedAt: createdAt,
      })),
      relances: s.relances ?? 0,
    };
    mails.push(mail);
    for (const [offsetDays, type, actor, label] of s.events) {
      events.push({
        id: uid(),
        mailId: id,
        ts: new Date(now + offsetDays * DAY).toISOString(),
        type,
        actor,
        label,
      });
    }
  }

  const notifs = [
    {
      id: uid(),
      ts: new Date(now - DAY).toISOString(),
      mailId: mails[1].id,
      message: `Relance : « ${mails[1].subject} » est en retard`,
      read: false,
    },
    {
      id: uid(),
      ts: new Date(now - 2 * DAY).toISOString(),
      mailId: mails[6].id,
      message: `2ᵉ relance sur « ${mails[6].subject} »`,
      read: false,
    },
    {
      id: uid(),
      ts: new Date(now - 3 * DAY).toISOString(),
      mailId: mails[4].id,
      message: `Nouveau commentaire sur « ${mails[4].subject} »`,
      read: true,
    },
  ];

  return {
    users,
    currentUserId: 'u-sec',
    directions,
    services,
    mails,
    events,
    notifs,
    seq,
  };
}
