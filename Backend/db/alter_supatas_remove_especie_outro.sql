USE ardap;

-- A especie "outro" saiu do formulario SUPATAS; o texto livre nao e mais usado.
-- ATENCAO: apaga os dados desta coluna; faca backup antes.
ALTER TABLE supatas_intake
    DROP COLUMN especie_outro;
