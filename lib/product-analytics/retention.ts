export type RetentionUser = {
  userId: string;
  /** Data de criacao da conta (coorte). */
  signedUpAt: Date;
  /** Datas de atividade (login, episodio marcado). */
  activityAt: Date[];
};

export type RetentionResult = {
  /** Dias apos o cadastro (1, 7, 30). */
  day: number;
  /** Usuarios da coorte ja velhos o bastante para medir esse dia. */
  cohortSize: number;
  /** Usuarios ativos na janela daquele dia. */
  retained: number;
  /** retained / cohortSize, null sem coorte. */
  rate: number | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Retencao D1/D7/D30: usuario conta como retido no dia N se teve atividade
 * na janela [cadastro + N dias, cadastro + N+1 dias). So entram na coorte
 * usuarios cadastrados ha pelo menos N+1 dias, para nao punir quem acabou
 * de chegar. Funcao pura para testar sem banco.
 */
export function computeRetention(users: RetentionUser[], days: number[] = [1, 7, 30], now = new Date()): RetentionResult[] {
  return days.map((day) => {
    const eligible = users.filter((user) => user.signedUpAt.getTime() + (day + 1) * DAY_MS <= now.getTime());
    const retained = eligible.filter((user) => {
      const windowStart = user.signedUpAt.getTime() + day * DAY_MS;
      const windowEnd = windowStart + DAY_MS;
      return user.activityAt.some((at) => at.getTime() >= windowStart && at.getTime() < windowEnd);
    }).length;

    return {
      day,
      cohortSize: eligible.length,
      retained,
      rate: eligible.length === 0 ? null : retained / eligible.length
    };
  });
}
