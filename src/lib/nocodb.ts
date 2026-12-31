/**
 * Cliente central de comunicação com o NocoDB
 * Fornece métodos tipados e auxiliares para ler, criar, atualizar e deletar registros.
 */

const NOCODB_URL = process.env.NOCODB_URL || "";
const NOCODB_TOKEN = process.env.NOCODB_API_TOKEN || "";
const NOCODB_BASE_ID = process.env.NOCODB_BASE_ID || "";

// Mapeamento estático dos IDs de tabela para performance máxima
export const NOCO_TABLES = {
  cris_tech_usuarios: "m0im76uzbdo9apw",
  cris_tech_layouts: "mqzt1sw4mlwktvd",
  cris_tech_clientes: "mwabzgavfk65sim",
  cris_tech_ordens_servico: "m8aa948r9nr0019",
  cris_tech_os_materiais: "mdqn1p3t9v8ajrb",
  cris_tech_orcamentos: "mxbj72yfv3cuteu",
  cris_tech_orcamento_itens: "mavbg7dw55zsrfd",
  cris_tech_orcamento_fotos: "mco32vl7lesh6op",
  cris_tech_modelos_observacao: "mzpylz6xqgj93dp",
  cris_tech_disparos: "mdqajdcsuibkep9",
  cris_tech_clientes_disparo: "m377z5egeqxmwpq",
  cris_tech_postagens_agendadas: "m5l2wtb2iye19ts",
} as const;

export type NocoTableName = keyof typeof NOCO_TABLES;

export interface NocoQueryParams {
  where?: string;
  limit?: number;
  offset?: number;
  sort?: string;
  fields?: string[];
}

export async function nocodbRequest<T = any>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: any;
    params?: Record<string, any>;
  } = {}
): Promise<T> {
  const { method = "GET", body, params } = options;

  let url = `${NOCODB_URL}${path}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        searchParams.append(k, String(v));
      }
    }
    const qs = searchParams.toString();
    if (qs) url += (url.includes("?") ? "&" : "?") + qs;
  }

  const res = await fetch(url, {
    method,
    headers: {
      "xc-token": NOCODB_TOKEN,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(`NocoDB Error [${res.status}] ${method} ${path}: ${errorText}`);
  }

  return (await res.json().catch(() => ({}))) as T;
}

/**
 * Operações por tabela
 */
export const nocodb = {
  async findMany<T = any>(tableName: NocoTableName, query: NocoQueryParams = {}): Promise<T[]> {
    const tableId = NOCO_TABLES[tableName];
    const params: Record<string, any> = {};
    if (query.where) params.where = query.where;
    params.limit = query.limit !== undefined ? query.limit : 1000;
    if (query.offset !== undefined) params.offset = query.offset;
    if (query.sort) params.sort = query.sort;
    if (query.fields) params.fields = query.fields.join(",");

    const res = await nocodbRequest<{ list: T[]; pageInfo: any }>(
      `/api/v2/tables/${tableId}/records`,
      { method: "GET", params }
    );
    return res.list || [];
  },

  async findOne<T = any>(tableName: NocoTableName, query: NocoQueryParams = {}): Promise<T | null> {
    const list = await nocodb.findMany<T>(tableName, { ...query, limit: 1 });
    return list[0] || null;
  },

  async findById<T = any>(tableName: NocoTableName, id: string): Promise<T | null> {
    const tableId = NOCO_TABLES[tableName];
    try {
      return await nocodbRequest<T>(`/api/v2/tables/${tableId}/records/${id}`, {
        method: "GET",
      });
    } catch {
      return null;
    }
  },

  async insert<T = any>(tableName: NocoTableName, data: Partial<T> | Partial<T>[]): Promise<T | T[]> {
    const tableId = NOCO_TABLES[tableName];
    const isArray = Array.isArray(data);
    const rawList = isArray ? data : [data];

    // Garante que cada registro tenha um UUID gerado automaticamente caso não fornecido
    const body = rawList.map((item: any) => ({
      id: item.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : undefined),
      ...item,
    }));

    const res = await nocodbRequest<any>(`/api/v2/tables/${tableId}/records`, {
      method: "POST",
      body,
    });
    return isArray ? res : res[0];
  },

  async update<T = any>(tableName: NocoTableName, id: string, data: Partial<T>): Promise<T> {
    const tableId = NOCO_TABLES[tableName];
    return await nocodbRequest<T>(`/api/v2/tables/${tableId}/records`, {
      method: "PATCH",
      body: [{ id, ...data }],
    });
  },

  async delete(tableName: NocoTableName, id: string): Promise<boolean> {
    const tableId = NOCO_TABLES[tableName];
    await nocodbRequest(`/api/v2/tables/${tableId}/records`, {
      method: "DELETE",
      body: [{ id }],
    });
    return true;
  },
};
