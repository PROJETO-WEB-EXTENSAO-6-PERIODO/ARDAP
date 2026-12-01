USE ardap;

-- Termos de castracao, cirurgia e eutanasia: quando o animal tem tutor, ele tambem assina.
-- Um ADD por comando: o TiDB nao aceita AFTER de uma coluna criada no mesmo ALTER.
ALTER TABLE castracao ADD COLUMN tem_tutor BOOLEAN NOT NULL DEFAULT FALSE AFTER assinatura_responsavel;
ALTER TABLE castracao ADD COLUMN assinatura_tutor TEXT NULL AFTER tem_tutor;

ALTER TABLE cirurgia ADD COLUMN tem_tutor BOOLEAN NOT NULL DEFAULT FALSE AFTER assinatura_responsavel;
ALTER TABLE cirurgia ADD COLUMN assinatura_tutor TEXT NULL AFTER tem_tutor;

ALTER TABLE eutanasia ADD COLUMN tem_tutor BOOLEAN NOT NULL DEFAULT FALSE AFTER assinatura_responsavel;
ALTER TABLE eutanasia ADD COLUMN assinatura_tutor TEXT NULL AFTER tem_tutor;
