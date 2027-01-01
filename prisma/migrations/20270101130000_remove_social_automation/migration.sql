-- Remove a automacao de posts sociais (Instagram) a pedido do operador.
-- Apaga as tabelas e enums exclusivos dela; a parte social do produto
-- (feed, listas, reviews, seguir usuarios) nao usa nenhuma destas tabelas.

-- DropTable
DROP TABLE IF EXISTS "SocialAutomationHistory";

-- DropTable
DROP TABLE IF EXISTS "SocialPublication";

-- DropTable
DROP TABLE IF EXISTS "SocialContent";

-- DropTable
DROP TABLE IF EXISTS "SocialTemplate";

-- DropEnum
DROP TYPE IF EXISTS "SocialAutomationAction";

-- DropEnum
DROP TYPE IF EXISTS "SocialPublicationStatus";

-- DropEnum
DROP TYPE IF EXISTS "SocialNetwork";

-- DropEnum
DROP TYPE IF EXISTS "SocialContentStatus";
