import {
  Body, Controller, Get, Post, ServiceUnavailableException, UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { JwtAuthGuard, Roles } from './auth/security.js';
import { validate } from './common/validation.js';

export const comunicadoInput = z.strictObject({
  titulo: z.string().trim().min(1).max(120),
  conteudo: z.string().trim().min(1).max(2000),
});
export const comunicadoResponse = comunicadoInput.extend({
  id: z.uuid(),
  publicado_em: z.iso.datetime(),
});

@Controller('comunicados')
@UseGuards(JwtAuthGuard)
export class ComunicadosController {
  private get directory() {
    return process.env.COMUNICADOS_DATA_DIR ?? 'data/comunicados';
  }

  @Get()
  @Roles('SUPER_ADMIN', 'PROFESSOR', 'ALUNO')
  async list() {
    const directory = this.directory;
    try {
      const files = await readdir(directory).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return [];
        throw error;
      });
      const comunicados = [];
      for (const file of files) {
        if (!/^[0-9a-f-]{36}\.json$/.test(file)) continue;
        comunicados.push(comunicadoResponse.parse(JSON.parse(await readFile(join(directory, file), 'utf8'))));
      }
      return comunicados.sort((a, b) => b.publicado_em.localeCompare(a.publicado_em) || a.id.localeCompare(b.id));
    } catch {
      throw new ServiceUnavailableException('Mural indisponivel.');
    }
  }

  @Post()
  @Roles('SUPER_ADMIN')
  async publish(@Body() body: unknown) {
    const input = validate(comunicadoInput, body);
    const comunicado = { ...input, id: randomUUID(), publicado_em: new Date().toISOString() };
    const directory = this.directory;
    const temp = join(directory, comunicado.id + '.tmp');
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(temp, JSON.stringify(comunicado), { flag: 'wx' });
      await rename(temp, join(directory, comunicado.id + '.json'));
      return comunicado;
    } catch {
      await unlink(temp).catch(() => {});
      throw new ServiceUnavailableException('Mural indisponivel.');
    }
  }
}
