USE ardap;

-- Assinatura salva de cada funcionario (chave do PNG no armazenamento)
ALTER TABLE users
    ADD COLUMN assinatura_path VARCHAR(255) NULL AFTER role;

-- O formulario de adocao gravava as observacoes em assinatura_ardap.
-- Elas vao para a coluna propria e assinatura_ardap passa a guardar
-- a assinatura desenhada do funcionario.
ALTER TABLE termo_adocao
    ADD COLUMN observacoes TEXT NULL AFTER aceite_termo;

UPDATE termo_adocao
SET observacoes = assinatura_ardap,
    assinatura_ardap = NULL
WHERE id > 0  -- o MySQL Workbench (safe updates) exige a chave no WHERE
  AND assinatura_ardap IS NOT NULL;
