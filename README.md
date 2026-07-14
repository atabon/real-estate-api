# Real Estate MVP - Backend

## Modèle de Données

Le projet utilise Prisma comme ORM avec PostgreSQL pour la gestion de la base de données.

### Entités principales

#### **User** (Utilisateurs)
- `id`: Identifiant unique
- `email`: Email unique
- `password`: Mot de passe hashé
- `name`: Nom complet
- `role`: Rôle (USER ou ADMIN)
- `createdAt`: Date de création
- `updatedAt`: Date de dernière modification

**Relations**: Un utilisateur peut avoir plusieurs réservations

---

#### **Property** (Propriétés immobilières)
- `id`: Identifiant unique
- `title`: Titre de l'annonce
- `description`: Description détaillée
- `price`: Prix (en devise locale)
- `city`: Ville
- `address`: Adresse complète
- `type`: Type (APARTMENT, HOUSE, VILLA, LAND, COMMERCIAL)
- `bedrooms`: Nombre de chambres
- `bathrooms`: Nombre de salles de bain
- `area`: Superficie en m²
- `image`: URL de l'image principal
- `status`: Statut (AVAILABLE, UNAVAILABLE, RENTED)
- `createdAt`: Date de création
- `updatedAt`: Date de dernière modification

**Relations**: Une propriété peut avoir plusieurs réservations

---

#### **Reservation** (Réservations)
- `id`: Identifiant unique
- `userId`: ID de l'utilisateur
- `propertyId`: ID de la propriété
- `status`: Statut (PENDING, CONFIRMED, CANCELLED, COMPLETED)
- `requestedAt`: Date de la demande
- `amount`: Montant de la réservation
- `notes`: Notes additionnelles
- `createdAt`: Date de création
- `updatedAt`: Date de dernière modification

**Relations**: 
- Liée à un User
- Liée à une Property
- Peut avoir plusieurs Payments

---

#### **Payment** (Paiements)
- `id`: Identifiant unique
- `reservationId`: ID de la réservation
- `provider`: Prestataire (MOMO, ORANGE_MONEY)
- `status`: Statut (PENDING, SUCCESS, FAILED, CANCELLED)
- `reference`: Référence de transaction
- `amount`: Montant payé
- `createdAt`: Date de création
- `updatedAt`: Date de dernière modification

**Relations**: Liée à une Reservation

---

## Architecture du Backend

```
backend/
├── src/
│   ├── controllers/      # Contrôleurs (logique de requête/réponse)
│   ├── services/         # Services (logique métier)
│   ├── routes/           # Définition des routes
│   ├── middleware/       # Middlewares (auth, validation, etc.)
│   ├── utils/            # Utilitaires
│   └── server.ts         # Point d'entrée du serveur
├── prisma/
│   └── schema.prisma     # Schéma Prisma
├── .env                  # Variables d'environnement
├── tsconfig.json         # Configuration TypeScript
└── package.json          # Dépendances et scripts
```

## Installation et configuration

### Prérequis
- Node.js (v18+)
- PostgreSQL (local ou cloud)

### Étapes

1. **Installer les dépendances** (si pas déjà fait)
   ```bash
   npm install @prisma/client
   ```

2. **Configurer la base de données**
   - Modifier `DATABASE_URL` dans `.env` avec votre URL PostgreSQL
   - Exemple: `postgresql://user:password@localhost:5432/real_estate_db?schema=public`

3. **Créer les migrations et tables**
   ```bash
   npm run prisma:migrate
   ```

4. **Lancer le serveur en développement**
   ```bash
   npm run dev
   ```

5. **Accès à Prisma Studio** (visualiser/éditer la BD)
   ```bash
   npm run prisma:studio
   ```

## Points clés du modèle

✅ Relations bien définies avec cascade delete
✅ Statuts pour gérer les workflows (réservation → paiement)
✅ Support de plusieurs prestataires de paiement
✅ Timestamps automatiques (createdAt, updatedAt)
✅ Rôles utilisateur pour l'administration
✅ Types de propriétés variées
