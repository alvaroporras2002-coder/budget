const guide = (id, tag, title, intro, exercise, prompt, action, tab) => ({
  id, tag, title, intro, exercise, prompt, action, tab,
  cover: new URL(`../../assets/images/guides/${id}/portada.webp`, import.meta.url).href
});

export const guides = [
  guide('compra-por-impulso', 'Impulso', 'Antes de comprar',
    'Una oferta o un día pesado pueden hacer que una compra se sienta urgente. Tómate un momento para ver cómo encaja en tu período.',
    ['Ponle un nombre y un monto a la compra.',
      'Abre el sobre correspondiente y compáralo con su saldo disponible.',
      'Si puedes esperar, anota cuándo la vas a revisar y cierra la tienda.'],
    '¿Cuánto quedaría para lo que todavía necesitas pagar?', 'Ver mis sobres', 'split'),
  guide('estres-por-pagos', 'Estrés', 'Cuando se acerca un pago',
    'Si todo parece urgente, mirar una fecha y un monto a la vez puede ayudarte a ordenar el siguiente paso.',
    ['Anota qué vence antes de tu próximo cobro.',
      'Confirma el monto y lo que ya reservaste. Si falta algo, escribe cuánto.',
      'Escoge una acción para hoy: revisar una fecha, mover una compra o consultar las opciones del pago.'],
    '¿Qué pago se acerca primero y cuánto te falta?', 'Revisar mi período', 'split'),
  guide('culpa-despues-de-gastar', 'Culpa', 'Después de un gasto que te pesa',
    'Un gasto es un dato. Registrarlo te permite ver su impacto y decidir cómo ajustar lo que queda del período.',
    ['Registra el monto real, aunque el sobre se pase del plan.',
      'Piensa qué esperabas obtener de esa compra y qué situación la hizo más fácil.',
      'Elige un ajuste pequeño y concreto para lo que queda del período.'],
    '¿Qué cambiarías en una situación similar?', 'Registrar o revisar un gasto', 'split'),
  guide('ansiedad-al-revisar', 'Ansiedad', 'Mirar tus números por partes',
    'Si abrir tu presupuesto abruma, limita la revisión de hoy a lo que necesitas saber para este cobro.',
    ['Encuentra la fecha de tu próximo cobro.',
      'Mira solo el ingreso, los compromisos y el total de gastos registrados.',
      'Anota un número pendiente y el momento en que lo vas a confirmar.'],
    '¿Qué monto puedes confirmar en dos minutos?', 'Ver mi resumen', 'split'),
  guide('calma-antes-de-decidir', 'Calma', 'Decidir con espacio',
    'Cuando hay margen para elegir, compara la compra con tus planes y con lo que realmente queda en la categoría.',
    ['Mira cuánto queda disponible en el sobre.',
      'Compara comprar hoy, esperar al próximo cobro o separar una parte ahora.',
      'Elige la opción que te deja espacio para lo que más te importa este período.'],
    '¿Qué opción te deja un margen con el que te sientes cómodo?', 'Consultar mi presupuesto', 'split'),
  guide('motivacion-para-una-meta', 'Metas', 'Volver a una meta',
    'Una meta grande puede sentirse distante. Tradúcela en un aporte concreto para el siguiente cobro.',
    ['Abre tu meta y encuentra cuánto te falta.',
      'Divide el monto pendiente entre los cobros que quedan hasta tu fecha.',
      'Compara ese aporte con tu presupuesto y ajusta el monto o el plazo si hace falta.'],
    '¿Qué aporte puedes repetir durante los próximos dos cobros?', 'Abrir mis metas', 'goals')
];

export const basics = [
  {
    title: 'Organizar cada cobro',
    body: 'Anota lo que recibiste, revisa qué fijos debes cubrir y mira cómo se reparte el resto. Si tus gastos reales superan un sobre, ajusta la distribución del próximo cobro usando lo que registraste.'
  },
  {
    title: 'Preparar un fondo de emergencia',
    body: 'Haz una lista de los gastos que seguirían llegando si cambia tu ingreso. Empieza con una meta que puedas seguir desde la app y registra los aportes que efectivamente apartes.'
  },
  {
    title: 'Entender tus deudas',
    body: 'Guarda por separado la cuota mensual, el saldo y la tasa. Con esos datos, el simulador puede comparar un abono adicional dirigido a la tasa más alta o al saldo más bajo.'
  },
  {
    title: 'Comparar escenarios de inversión',
    body: 'Prueba distintos aportes y plazos en el simulador. Distingue el dinero que aportarías de la ganancia hipotética y consulta las condiciones y comisiones antes de tomar una decisión.'
  }
];
