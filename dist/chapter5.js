(function () {
  'use strict';
  /* Chapitre 5 · Cycle ML & métriques d'évaluation. Contenu en diapositives : cm05.html (cm05.js, moteur deck-engine.js).
     Ce fichier ne garde que le plan : chaque partie ouvre les diapositives à son début (cm05.html#pN).
     Ancienne version lue en défilant : tmp/ancien-ch5/. */
  const parts = [
    ['cyc-cycle', 'Cycle de vie du Machine Learning', 5],
    ['cyc-donnees', 'Préparation des données', 19],
    ['cyc-features', 'Feature engineering', 8],
    ['cyc-entrainement', 'Entraînement et hyperparamètres', 5],
    ['cyc-evaluation', 'Évaluer un modèle', 5],
    ['cyc-roc', 'Courbe ROC et AUC', 24],
    ['cyc-avancees', 'Métriques avancées de classification', 22],
    ['cyc-synthese', 'Synthèse', 2]
  ];
  window.SID34_CHAPTER_5 = {
    id: 'cycle-ml', number: '05', title: 'Cycle ML & Métriques d’évaluation',
    subtitle: 'Préparation des données, feature engineering, hyperparamètres, métriques de régression et de classification.',
    duration: 90, slideCount: 0, deck: 'cm05.html',
    lessons: parts.map(([id, title, duration], i) => ({id, title, duration, deckPart: i + 1, slides: [], blocks: []}))
  };
})();
