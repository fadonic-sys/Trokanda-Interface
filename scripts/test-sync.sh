#!/bin/bash
# Script de test de synchronisation TROKANDA
# Usage: ./scripts/test-sync.sh [API_URL]

set -e

API_URL="${1:-http://localhost:5000}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
TEST_TITLE="VALIDATION_SYNC_${TIMESTAMP}"

echo "=== TEST DE SYNCHRONISATION TROKANDA ==="
echo "API URL: ${API_URL}"
echo "Test ID: ${TEST_TITLE}"
echo ""

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_status() {
    if [ "$1" = "OK" ]; then
        echo -e "${GREEN}[OK]${NC} $2"
    elif [ "$1" = "FAIL" ]; then
        echo -e "${RED}[FAIL]${NC} $2"
    else
        echo -e "${YELLOW}[INFO]${NC} $2"
    fi
}

# Test 1: Vérifier que l'API répond
echo "ÉTAPE 1/4 - Vérification API..."
HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "${API_URL}/api/listings" --max-time 10 2>/dev/null || echo "000")

if [ "$HEALTH_CHECK" = "200" ] || [ "$HEALTH_CHECK" = "401" ]; then
    print_status "OK" "API accessible (HTTP ${HEALTH_CHECK})"
else
    print_status "FAIL" "API inaccessible (HTTP ${HEALTH_CHECK})"
    echo ""
    echo "L'API ne répond pas. Causes possibles:"
    echo "  - Base de données déconnectée"
    echo "  - Serveur non démarré"
    echo "  - URL incorrecte"
    exit 1
fi

# Test 2: Vérifier la base de données via l'API
echo ""
echo "ÉTAPE 2/4 - Test de lecture BDD..."
LISTINGS_RESPONSE=$(curl -s "${API_URL}/api/listings?limit=1" --max-time 15 2>/dev/null || echo '{"error": "timeout"}')

if echo "$LISTINGS_RESPONSE" | grep -q "error\|Error\|TIMEOUT"; then
    print_status "FAIL" "Lecture BDD échouée"
    echo "Réponse: ${LISTINGS_RESPONSE:0:200}"
    exit 1
else
    print_status "OK" "Lecture BDD fonctionnelle"
fi

# Test 3: Vérifier l'endpoint auth
echo ""
echo "ÉTAPE 3/4 - Test authentification..."
AUTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "${API_URL}/api/auth/user" --max-time 5 2>/dev/null || echo "000")

if [ "$AUTH_CHECK" = "200" ] || [ "$AUTH_CHECK" = "401" ]; then
    print_status "OK" "Endpoint auth fonctionnel (HTTP ${AUTH_CHECK})"
else
    print_status "FAIL" "Endpoint auth inaccessible (HTTP ${AUTH_CHECK})"
fi

# Test 4: Vérifier les types de listings
echo ""
echo "ÉTAPE 4/4 - Test filtres..."
for TYPE in "flight" "hotel" "activity"; do
    TYPE_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "${API_URL}/api/listings?type=${TYPE}" --max-time 10 2>/dev/null || echo "000")
    if [ "$TYPE_CHECK" = "200" ]; then
        print_status "OK" "Filtre type=${TYPE} fonctionnel"
    else
        print_status "FAIL" "Filtre type=${TYPE} échoué (HTTP ${TYPE_CHECK})"
    fi
done

echo ""
echo "=== RÉSUMÉ ==="
echo "Tous les tests de base ont été exécutés."
echo ""
echo "Pour un test complet de synchronisation:"
echo "1. Créer une offre avec le titre: ${TEST_TITLE}"
echo "2. Vérifier qu'elle apparaît dans l'admin"
echo "3. Modifier l'offre depuis l'admin"
echo "4. Vérifier que la modification est visible côté public"
echo ""
echo "=== FIN DU TEST ==="
