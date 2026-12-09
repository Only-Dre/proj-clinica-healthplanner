-- Exclusão lógica: médico ou paciente inativo some das listas e não pode ter
-- consulta agendada, mas continua no histórico das consultas (chaves estrangeiras).
ALTER TABLE medico ADD COLUMN ativo BOOLEAN DEFAULT TRUE NOT NULL;
ALTER TABLE paciente ADD COLUMN ativo BOOLEAN DEFAULT TRUE NOT NULL;
