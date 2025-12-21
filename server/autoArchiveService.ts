import { storage } from "./storage";
import { log } from "./index";

const ARCHIVE_SUBJECTS = [
  "Cette belle opportunité a tiré sa révérence… mais d'autres arrivent !",
  "Zut… personne n'a profité de votre annonce cette fois-ci !",
  "La star du jour s'est retirée… prêtes pour la prochaine scène ?",
  "Votre annonce a fait son tour… il est temps de briller avec la suivante !",
  "Elle a été rapide, cette annonce… mais ne vous inquiétez pas, d'autres arrivent !",
  "Pas de clics cette fois-ci… mais le show continue !",
  "Votre annonce a pris sa pause… de nouvelles aventures vous attendent !",
  "Elle est partie, mais l'opportunité frappe toujours à la porte !",
  "Personne n'a cliqué… mais rien n'empêche de retenter l'expérience !",
  "Le rideau est tombé sur cette annonce… à vous de jouer pour la prochaine !",
  "Cette annonce a fermé ses portes… prêtes pour la suivante ?",
  "Un petit moment sans succès… mais de grandes chances arrivent bientôt !",
  "Le temps de votre annonce est écoulé… mais vos nouvelles idées n'attendent que vous !",
  "Pas de fans cette fois… mais le prochain show sera à vous !",
  "Votre annonce s'est reposée… il est temps de remettre le couvert !"
];

const usedSubjectsPerUser: Map<string, Set<number>> = new Map();

function getRandomSubjectForUser(userId: string): string {
  if (!usedSubjectsPerUser.has(userId)) {
    usedSubjectsPerUser.set(userId, new Set());
  }
  
  const usedIndices = usedSubjectsPerUser.get(userId)!;
  
  if (usedIndices.size >= ARCHIVE_SUBJECTS.length) {
    usedIndices.clear();
  }
  
  const availableIndices = ARCHIVE_SUBJECTS
    .map((_, index) => index)
    .filter(index => !usedIndices.has(index));
  
  const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
  usedIndices.add(randomIndex);
  
  return ARCHIVE_SUBJECTS[randomIndex];
}

function parseTravelDate(travelDate: string): Date | null {
  if (!travelDate) return null;
  
  const isoRangeMatch = travelDate.match(/(\d{4})-(\d{2})-(\d{2})\s*[-–]\s*(\d{4})-(\d{2})-(\d{2})/);
  if (isoRangeMatch) {
    return new Date(parseInt(isoRangeMatch[4]), parseInt(isoRangeMatch[5]) - 1, parseInt(isoRangeMatch[6]));
  }
  
  const frRangeMatch = travelDate.match(/(\d{2})\/(\d{2})\/(\d{4})\s*[-–]\s*(\d{2})\/(\d{2})\/(\d{4})/);
  if (frRangeMatch) {
    return new Date(parseInt(frRangeMatch[6]), parseInt(frRangeMatch[5]) - 1, parseInt(frRangeMatch[4]));
  }
  
  const isoDateMatch = travelDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateMatch) {
    return new Date(parseInt(isoDateMatch[1]), parseInt(isoDateMatch[2]) - 1, parseInt(isoDateMatch[3]));
  }
  
  const frDateMatch = travelDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (frDateMatch) {
    return new Date(parseInt(frDateMatch[3]), parseInt(frDateMatch[2]) - 1, parseInt(frDateMatch[1]));
  }
  
  const altDateMatch = travelDate.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (altDateMatch) {
    return new Date(parseInt(altDateMatch[3]), parseInt(altDateMatch[2]) - 1, parseInt(altDateMatch[1]));
  }
  
  const monthMatch = travelDate.match(/(\d{1,2})\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+(\d{4})/i);
  if (monthMatch) {
    const months: Record<string, number> = {
      'janvier': 0, 'février': 1, 'mars': 2, 'avril': 3, 'mai': 4, 'juin': 5,
      'juillet': 6, 'août': 7, 'septembre': 8, 'octobre': 9, 'novembre': 10, 'décembre': 11
    };
    return new Date(parseInt(monthMatch[3]), months[monthMatch[2].toLowerCase()], parseInt(monthMatch[1]));
  }
  
  const firstIsoMatch = travelDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (firstIsoMatch) {
    const parts = travelDate.split(/\s*[-–]\s*/);
    if (parts.length >= 2) {
      const lastPart = parts[parts.length - 1].trim();
      const lastMatch = lastPart.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (lastMatch) {
        return new Date(parseInt(lastMatch[1]), parseInt(lastMatch[2]) - 1, parseInt(lastMatch[3]));
      }
    }
    return new Date(parseInt(firstIsoMatch[1]), parseInt(firstIsoMatch[2]) - 1, parseInt(firstIsoMatch[3]));
  }
  
  return null;
}

function generateArchiveMessage(userName: string, listingTitle: string): string {
  const firstName = userName?.split(' ')[0] || 'Cher utilisateur';
  
  return `Bonjour ${firstName},

Nous vous informons que votre annonce "${listingTitle}" a atteint sa date d'expiration et a été automatiquement archivée dans notre système.

Vos annonces archivées restent accessibles dans votre espace personnel pour consultation.

C'est également une excellente occasion de poster de nouvelles annonces pour continuer à partager vos opportunités avec votre entourage et la communauté Trokanda.

Nous vous remercions pour votre confiance et restons à votre disposition pour toute question ou assistance.

À très bientôt sur Trokanda !

L'équipe Trokanda`;
}

export async function checkAndArchiveExpiredListings(): Promise<void> {
  try {
    const listings = await storage.getListings({ 
      status: "active",
      includeAllModerationStatuses: true 
    });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let archivedCount = 0;
    
    for (const listing of listings) {
      if (listing.status !== 'active') continue;
      
      const travelDate = parseTravelDate(listing.travelDate);
      
      if (!travelDate) continue;
      
      travelDate.setHours(23, 59, 59, 999);
      
      if (travelDate < today) {
        await storage.updateListingStatus(listing.id, 'archived');
        
        const seller = await storage.getUser(listing.sellerId);
        
        if (seller) {
          const subject = getRandomSubjectForUser(seller.id);
          const message = generateArchiveMessage(seller.name || '', listing.title);
          
          await storage.createNotification({
            userId: seller.id,
            type: 'listing_archived',
            title: subject,
            message: message,
            actionUrl: '/dashboard?tab=archives'
          });
          
          log(`Archived expired listing ${listing.id} (${listing.title}) for user ${seller.id}`, 'auto-archive');
        }
        
        archivedCount++;
      }
    }
    
    if (archivedCount > 0) {
      log(`Auto-archived ${archivedCount} expired listing(s)`, 'auto-archive');
    }
  } catch (error: any) {
    log(`Error in auto-archive service: ${error.message}`, 'auto-archive');
  }
}

export function startAutoArchiveService(intervalMinutes: number = 60): NodeJS.Timeout {
  log(`Starting auto-archive service (checking every ${intervalMinutes} minutes)`, 'auto-archive');
  
  checkAndArchiveExpiredListings();
  
  return setInterval(() => {
    checkAndArchiveExpiredListings();
  }, intervalMinutes * 60 * 1000);
}
