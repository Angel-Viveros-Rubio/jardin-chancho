// Only PUBLIC connection details belong here. Never paste service_role or a password.
export const CONFIG = Object.freeze({
  supabaseUrl: 'https://lxtkbricgjtgmukjnslb.supabase.co',
  supabasePublishableKey: 'sb_publishable_ZlUkvH9EA2CqTZW9m2HGjg_za3BS2zG',
  gardenId: 'b1000000-0000-4000-8000-000000000001',
  startDate: '2026-12-10',
  bloomDate: '2027-10-01',
  careZone: 'America/New_York',
  angelZone: 'America/Mexico_City',
  stageThresholds: [0, 0.04, 0.14, 0.29, 0.47, 0.65, 0.84, 1],
  insectProbability: 0.38,
  maxPetRewards: 20,
  pollMilliseconds: 30000,
  bucket: 'bloom-private',
  // The demo is ALWAYS isolated. ?demo=1 on any page explicitly selects it.
  demoWhenUnconfigured: true,
  sprites: {
    // Example: plant: {src:'assets/sprites/plant.png',width:64,height:96,frames:8,fps:4,anchor:[0.5,1]}
  },
});
export const STAGES = ['Semilla', 'Primer brote', 'Hojitas nuevas', 'Planta joven', 'Raíces de amor', 'Nuestro capullo', 'Casi un abrazo', 'Florecer contigo'];
export const FINAL_LETTER = 'Durante todos estos meses cuidaste esta pequeña flor, mientras nosotros cuidábamos algo mucho más grande: nuestro amor.\n\nCada gota de agua, cada día de espera, cada llamada y cada noche juntos nos trajeron hasta aquí.\n\nHoy ya no necesitas imaginar cómo sería abrazarme.\n\nHoy, mi amor, por fin puedo florecer a tu lado.';
export const EVENT_TYPES = {letter:'Carta de amor',butterfly:'Mariposa',shooting_star:'Estrella fugaz',hug:'Abrazo',heart:'Corazones',photo:'Fotografía',poem:'Poema',decoration:'Decoración',mystery:'Regalo misterioso',petals:'Lluvia de pétalos',weather:'Cielo especial'};
