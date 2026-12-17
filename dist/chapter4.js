(function () {
  'use strict';
  /* Chapitre 4 · Agrégation (Ensemble Learning). D'après lecture4.pdf (cours 2025-2026) : mêmes parties, mêmes
     diapositives, mêmes figures (assets/lecture4). Repris de la version MLF110 (CM 6) : exemple AdaBoost à 5 observations,
     exemple θₖ, vote d'une forêt expliqué, somme des souches d'AdaBoost, gradient boosting et XGBoost sur 4 maisons.
     Expériences : ensemble-stories.js. Questions « Vérifier ses acquis » : practice.js. Lu en défilant. */
  let number = 0;
  const S = (id, title, blocks) => ({id, title, blocks, extra: false, fresh: false, open: false, number: ++number, hidden: false});
  const P = (html, title) => ({type: 'prose', title, html});
  const F = (tex, explanation) => ({type: 'formula', tex, explanation: explanation || ''});
  const C = (title, html) => ({type: 'callout', title, html});
  const T = (headers, rows) => ({type: 'table', headers, rows});
  const FIG = (src, alt, caption) => ({type: 'figure', src: 'assets/lecture4/' + src, alt, caption});
  const R = String.raw;
  const ul = items => '<ul>' + items.map(t => '<li>' + t + '</li>').join('') + '</ul>';
  const ol = items => '<ol>' + items.map(t => '<li>' + t + '</li>').join('') + '</ol>';
  const lesson = (id, title, duration, intro, objective, outcome, exitQuestion, slides) => ({id, title, duration, intro, objective, outcome, exitQuestion, slides, blocks: slides.flatMap(s => s.blocks)});

  /* ================= 1. Principes généraux ================= */
  const principes = lesson('ens-principes', 'Ensemble Learning : principes généraux', 18,
    'Plusieurs modèles imparfaits, combinés, peuvent faire mieux que chacun d’eux.',
    'Expliquer pourquoi la moyenne de modèles réduit la variance, et quand elle ne sert à rien.',
    'Agréger réduit la variance si les modèles sont diversifiés (peu corrélés).',
    'Pourquoi agréger des modèles identiques n’apporte-t-il rien ?', [
      S('ens-bocal', 'Motivation : Wisdom of the crowds', [
        FIG('bocal.jpg', 'Un bocal rempli de bonbons de couleur, un crayon à côté pour l’échelle'),
        C('Question', '<p>Combien d’objets y a-t-il dans ce bocal ?</p>')]),
      S('ens-foules', 'Wisdom of the crowds', [
        P('<p>Francis Galton montre que la moyenne d’estimations bruitées devient précise lorsque les erreurs sont peu corrélées.</p>'),
        P(ul(['Chaque modèle ↔ un étudiant', 'Chaque prédiction est bruitée', 'L’agrégation stabilise la prédiction']), 'Lien avec l’Ensemble Learning'),
        C('Attention', '<p>Cela fonctionne uniquement si les estimateurs sont <strong>diversifiés</strong> et peu corrélés.</p>')]),
      S('ens-moyennage', 'Effet du moyennage', [
        P(R`<p>Soient \(M\) estimateurs :</p>`),
        F(R`\hat f(x)=\frac1M\sum_{m=1}^{M}g_m(x)`),
        P(R`<p>Si \(\operatorname{Var}(g_m)=\sigma^2\) et \(\operatorname{Corr}(g_m,g_{m'})=\rho\), alors :</p>`),
        F(R`\operatorname{Var}(\hat f)=\rho\,\sigma^2+\frac{1-\rho}{M}\,\sigma^2`, 'Le premier terme ne baisse jamais avec M : il vient de ce que les modèles ont en commun. Le second est divisé par M.'),
        C('Attention', R`<p>Si \(\rho\approx1\), l’agrégation est inutile.</p>`)]),
      S('ens-instable', 'But why ?', [
        P('<p>Un classifieur est dit <em>instable</em> lorsque de faibles modifications du jeu d’apprentissage entraînent des changements significatifs du modèle appris.</p>', 'Classifieur instable'),
        FIG('arbres-instables.png', 'Deux arbres de décision : un arbre entièrement sur-ajusté, aux régions de décision morcelées, et un arbre équilibré', 'À gauche, un arbre sur-ajusté : ses régions suivent chaque point. À droite, un arbre équilibré.')]),
      S('ens-taxonomie', 'Taxonomie des méthodes d’agrégation', [
        {type: 'figures', items: [
          {src: 'assets/lecture4/parallele-homogene.png', alt: 'Parallèles homogènes', caption: 'Parallèles homogènes : modèles identiques entraînés indépendamment (bagging, forêts aléatoires).'},
          {src: 'assets/lecture4/sequentiel-adaptatif.png', alt: 'Séquentiels adaptatifs', caption: 'Séquentiels adaptatifs : chaque modèle corrige les erreurs des précédents (AdaBoost, LogitBoost).'}]},
        {type: 'figures', items: [
          {src: 'assets/lecture4/parallele-heterogene.png', alt: 'Parallèles hétérogènes', caption: 'Parallèles hétérogènes : modèles de nature différente agrégés (stacking, blending).'},
          {src: 'assets/lecture4/sequentiel-gradient.png', alt: 'Séquentiels par gradient', caption: 'Séquentiels par gradient : optimisation séquentielle d’une perte (Gradient Boosting, XGBoost).'}]}]),
      S('ens-premier', 'Notre premier ensemble', [
        P('<p>Surmonter le compromis <em>biais / variance</em> des modèles individuels en construisant un <strong>ensemble de modèles</strong>.</p>', 'Objectif'),
        FIG('premier-ensemble.png', 'Six régresseurs différents (ridge à noyau, SVM, arbre, k plus proches voisins, processus gaussien, perceptron multicouche) entraînés sur les mêmes données ; leurs prédictions sont agrégées')])
    ]);

  /* ================= 2. Parallèles homogènes ================= */
  const bagging = lesson('ens-bagging', 'Bagging et forêts aléatoires', 24,
    'Le même algorithme, entraîné sur des tirages différents des données, puis une moyenne ou un vote.',
    'Construire un échantillon bootstrap, décrire le bagging et ce qu’une forêt aléatoire ajoute.',
    'Le bagging réduit la variance ; une forêt ajoute du hasard (θₖ) pour décorréler les arbres.',
    'Qu’ajoute une forêt aléatoire au bagging d’arbres ?', [
      S('bag-def', 'Parallèles homogènes : Bagging', [
        P(R`<p>Le <strong>bagging</strong> consiste à construire plusieurs estimateurs \(g_1,\dots,g_B\) en entraînant le même algorithme sur des <strong>échantillons bootstrap</strong> du jeu de données, puis à agréger leurs prédictions.</p>`, 'Définition'),
        FIG('bagging.png', 'Bagging : échantillons bootstrap des données d’entraînement, un modèle de base par échantillon, puis agrégation des prédictions')]),
      S('bag-bootstrap', 'Échantillonnage bootstrap : comment construit-on les gₖ ?', [
        P(R`<p>À partir de l’échantillon d’apprentissage \(\mathcal D=\{(X_i,Y_i)\}_{i=1}^{n}\), on génère \(B\) jeux bootstrap \(\mathcal D_1,\dots,\mathcal D_B\) en tirant <strong>avec remise</strong> \(n\) observations parmi \(\mathcal D\).</p>`, 'Bootstrap'),
        P(ol([R`Pour \(k=1,\dots,B\) : tirer \(\mathcal D_k\) par bootstrap`, R`Entraîner \(g_k\) sur \(\mathcal D_k\)`, R`Agréger : \(\hat g(x)=\frac1B\sum_{k=1}^{B}g_k(x)\)`]), 'Procédure Bagging'),
        C('À retenir', '<p>Le bootstrap crée de la <strong>diversité</strong> : les modèles voient des données légèrement différentes, donc leurs erreurs sont moins corrélées.</p>')]),
      S('bag-anim', 'Le bootstrap en action', [{type: 'ens-boot-story'}]),
      S('bag-choix', 'Choix de B et du modèle de base', [
        P(ul([R`Plus \(B\) est grand, plus l’agrégation stabilise la prédiction.`, R`En pratique : on prend \(B\) assez grand (coût calcul) et on observe la stabilisation.`]), R`Choix du nombre d’itérations \(B\)`),
        P('<p>Le bagging est particulièrement efficace pour des modèles <strong>instables</strong> (haute variance), par exemple les arbres de décision (CART).</p>', 'Quel modèle de base ?'),
        C('Attention', '<p>Si le modèle de base est déjà très stable (faible variance), le gain du bagging est souvent limité.</p>')]),
      S('bag-bilan', 'Bilan : ce qu’apporte le bagging', [
        P(ul(['Le bagging vise principalement : <strong>variance ↓</strong>', R`Gain important si les erreurs des \(g_k\) sont <strong>peu corrélées</strong>`, 'Très adapté aux estimateurs instables (arbres)']), 'Conclusion'),
        C('Attention : limite', R`<p>Si les \(g_k\) sont trop similaires (\(\rho\approx1\)), l’agrégation apporte peu.</p>`)]),
      S('rf-def', 'Des arbres de décision aux forêts', [
        P(R`<p>Une <strong>forêt aléatoire</strong> (Random Forest, RF) est un ensemble d’arbres de décision, chacun étant « randomisé ».</p>` +
          ul([R`Collection de \(L\) arbres \(\{h_k=h(\mathbf x,\theta_k),\ k=1,\dots,L\}\)`, R`Les \(\{\theta_k\}\) sont des vecteurs aléatoires i.i.d. (indépendants et identiquement distribués)`])),
        FIG('foret.png', 'Plusieurs arbres de décision construits à partir du jeu d’entraînement et de vecteurs aléatoires θ1, θ2, …, θL')]),
      S('rf-theta', 'Que contient θₖ ? Un exemple', [
        P(R`<p>\(\theta_k\) = <strong>tout le hasard utilisé pour construire l’arbre \(k\)</strong> : quelles lignes il voit (bootstrap) et quelles variables il a le droit de tester à chaque nœud.</p><p>Exemple : 5 animaux (lignes 1 à 5), 4 variables : <em>taille, poids, âge, pelage</em> ; 2 variables tirées par nœud.</p>`),
        T(['Arbre', 'Lignes tirées (bootstrap)', 'Variables permises à la racine', 'Racine choisie'], [
          [R`\(h_1\) avec \(\theta_1\)`, '2, 5, 5, 1, 3', 'taille, âge', 'taille ≤ 40'],
          [R`\(h_2\) avec \(\theta_2\)`, '4, 4, 2, 3, 1', 'poids, pelage', 'poids ≤ 12'],
          [R`\(h_3\) avec \(\theta_3\)`, '1, 3, 3, 5, 2', 'âge, poids', 'âge ≤ 6']]),
        C('À retenir', R`<p>Même algorithme, mêmes données de départ, mais des \(\theta_k\) différents : des arbres différents, donc des erreurs peu corrélées. « i.i.d. » : chaque arbre tire son \(\theta_k\) avec le même dé, indépendamment des autres.</p>`)]),
      S('rf-vote', 'Forêt aléatoire : le vote', [
        P(R`<p>Chaque arbre attribue un vote unitaire à la classe la plus populaire pour l’entrée \(\mathbf x\).</p><p>Ici, \(\lambda\) <strong>désigne une classe</strong> : \(\lambda_1=\) chat, \(\lambda_2=\) chien. (Rien à voir avec le \(\lambda\) de Ridge ou de XGBoost.)</p>`),
        FIG('foret-vote.png', 'Une nouvelle instance x parcourt chaque arbre ; les votes des arbres donnent la classe prédite')]),
      S('rf-vote-compte', 'Le vote, compté à la main', [
        P(R`<p>5 arbres (\(L=5\)) regardent le même animal \(\mathbf x\). \(I(\dots)\) vaut <strong>1</strong> si l’arbre vote pour la classe, <strong>0</strong> sinon.</p>`),
        T(['Arbre', R`Vote \(h_k(\mathbf x)\)`, R`\(I(h_k(\mathbf x)=\lambda_1)\) : chat ?`, R`\(I(h_k(\mathbf x)=\lambda_2)\) : chien ?`], [
          [R`\(h_1\)`, 'chat', '1', '0'],
          [R`\(h_2\)`, 'chat', '1', '0'],
          [R`\(h_3\)`, 'chien', '0', '1'],
          [R`\(h_4\)`, 'chat', '1', '0'],
          [R`\(h_5\)`, 'chien', '0', '1'],
          [R`\(\sum_{k=1}^{5}\)`, 'nombre de voix', '3', '2']]),
        F(R`\hat y=\arg\max_{\lambda_i}\sum_{k=1}^{L}I\big(h_k(\mathbf x)=\lambda_i\big)=\lambda_1=\text{chat}`, 'La somme compte les voix de chaque classe (dernière ligne) ; argmax garde la classe qui en a le plus : 3 > 2.')]),
      S('rf-tirage', 'Forêt aléatoire : le tirage', [
        P(ul([R`Problème : on ne contrôle pas la taille de \(\mathcal D_k\)`, R`Solution : tirer aléatoirement \(p\) instances de \(\mathcal D\), avec \(p&lt;n\)`, R`Problème : la diversité est inversement proportionnelle à \(p\)`, R`Solution : tirer aléatoirement <strong>avec remise</strong> \(p\) instances de \(\mathcal D\)`])),
        FIG('foret-tirage.png', 'Tirage avec remise de p instances de D vers D_k')]),
      S('rf-slider', 'Un arbre ou une forêt ?', [{type: 'ens-forest-story'}])
    ]);

  /* ================= 3. Séquentiels adaptatifs ================= */
  const ITER = [
    ['<strong>Initialisation</strong> : toutes les instances ont le même poids (importance identique pour l’apprentissage).', 'Apprentissage d’un <em>stump</em> (arbre de profondeur 1) : une instance rouge est mal classée.'],
    ['Augmentation du poids de cette instance rouge afin qu’elle ait un impact plus important sur l’apprentissage.', 'Apprentissage d’un <em>stump</em> : une instance rouge différente est mal classée.'],
    ['Mise à jour des poids afin d’intégrer cette nouvelle erreur pour l’apprentissage du classifieur suivant.', 'Apprentissage d’un <em>stump</em> : une instance bleue est mal classée.'],
    ['Mise à jour des poids : trois instances « difficiles » reçoivent un poids plus élevé.', 'Apprentissage d’un <em>stump</em> : une nouvelle instance bleue est mal classée.'],
    ['Mise à jour des poids.', 'Apprentissage d’un <em>stump</em> : retour au premier classifieur.']];
  const adaboost = lesson('ens-adaboost', 'Boosting et AdaBoost', 28,
    'Des classifieurs faibles, appris l’un après l’autre, chacun sur les erreurs du précédent.',
    'Dérouler une itération d’AdaBoost à la main : erreur pondérée, poids du classifieur, nouveaux poids.',
    'AdaBoost augmente le poids des exemples mal classés et combine les classifieurs par un vote pondéré.',
    'Quel poids α reçoit un classifieur qui ne fait pas mieux que le hasard ?', [
      S('ada-apprenabilite', 'Apprenabilité', [
        P(ul(['Un problème est fortement apprenable si l’on peut apprendre un modèle aussi précis que souhaité', 'La probabilité d’échec est contrôlée']), 'Apprenabilité forte'),
        P(ul(['Un problème est faiblement apprenable si l’on peut apprendre un modèle <em>juste un peu meilleur que le hasard</em>', 'Le classifieur n’est pas parfait, mais il fait mieux qu’une prédiction aléatoire', 'Ce type de classifieur est appelé <em>classifieur faible</em>']), 'Apprenabilité faible'),
        FIG('apprenabilite.png', 'Taux d’erreur entre 0 et 1 : un apprenant fort proche de 0, un apprenant faible juste sous 0,5')]),
      S('ada-intro', 'Introduction au boosting', [
        P(ul([R`<strong>Question clé :</strong> peut-on transformer un apprenant faible \(\mathcal A\) en un apprenant fort \(\mathcal A'\) ?`,
          R`<strong>Idée clé :</strong> puisque \(\mathcal A\) fournit un classifieur faible \(h\) pour un ensemble de données \(\mathcal D\), on construit plusieurs ensembles \(\mathcal D_k\) différents afin d’obtenir plusieurs classifieurs faibles \(h_k\), puis on les combine`,
          R`La différence avec le bagging : les \(\mathcal D_k\) sont construits de manière à se concentrer sur les erreurs de \(h_{k-1}\)`])),
        FIG('boosting-intro.png', 'Deux apprenants faibles à 33 % d’erreur combinés en un apprenant fort à 0 % d’erreur')]),
      ...ITER.map(([a, b], i) => S('ada-iter-' + (i + 1), 'Illustration du boosting : itération ' + (i + 1), [
        FIG('boosting-' + (i + 1) + '.png', 'Itération ' + (i + 1) + ' du boosting : souche et poids des instances'), P(ul([a, b]))])),
      S('ada-vote', 'Illustration du boosting : vote', [
        P(ul(['Combiner les classifieurs par un vote pondéré', 'La diversité est créée en faisant en sorte que les classifieurs se concentrent sur des instances différentes']) +
          R`<p>Les mêmes 11 points, AdaBoost avec des souches : chaque souche vote <strong>+1 (bleu)</strong> ou <strong>−1 (rouge)</strong>, multiplié par son poids \(\alpha\).</p>`),
        FIG('ada-somme.svg', 'Trois souches pondérées par α (1,15 ; 1,47 ; 1,81) s’additionnent ; le signe de la somme classe correctement les 11 points'),
        C('À retenir', R`<p>Point rouge \((0{,}58\,;\,0{,}8)\) : \(F=1{,}15-1{,}47-1{,}81=-2{,}13&lt;0\) ⇒ <strong>rouge</strong>. Seule, \(h_1\) se trompait sur ce point ; la somme le corrige.</p>`)]),
      S('ada-cadre', 'AdaBoost', [
        P(ul([R`Ensemble d’apprentissage : \(\{(x_i,y_i)\}_{i=1}^{n}\) avec \(y_i\in\{-1,+1\}\)`, R`Apprenant faible \(\mathcal A\) produisant un classifieur \(h:\mathcal X\to\{-1,+1\}\)`,
          R`Hypothèse : \(\mathcal A\) est légèrement meilleur qu’un tirage aléatoire, \(\mathbb P(h(x)=y)>\frac12\)`, 'Objectif : construire un classifieur fort à partir de classifieurs faibles']))]),
      S('ada-principe', 'Principe fondamental d’AdaBoost', [
        P(ul(['Maintien d’une distribution de poids sur les exemples d’apprentissage',
          'À chaque itération :' + ul(['apprentissage d’un classifieur faible sur les données pondérées', 'augmentation du poids des exemples mal classés', 'diminution du poids des exemples bien classés']),
          'Chaque classifieur se concentre sur les erreurs des précédents', 'La prédiction finale repose sur un vote pondéré']))]),
      S('ada-algo', 'Algorithme AdaBoost', [
        P(R`<p><strong>1. Initialisation des poids</strong> :</p>`), F(R`w_i^{(1)}=\frac1n`),
        P(R`<p><strong>2. Pour \(t=1,\dots,T\)</strong> : apprendre le classifieur faible \(h_t\) avec les poids \(w^{(t)}\), puis :</p>`),
        F(R`\varepsilon_t=\sum_{i=1}^{n}w_i^{(t)}\,\mathbb 1[h_t(x_i)\neq y_i]`, 'Erreur pondérée : la somme des poids des exemples mal classés.'),
        F(R`\alpha_t=\frac12\ln\Big(\frac{1-\varepsilon_t}{\varepsilon_t}\Big)`, 'Poids du classifieur : grand si son erreur est petite, nul si ε = 0,5.'),
        F(R`w_i^{(t+1)}\propto w_i^{(t)}\,e^{-\alpha_t y_i h_t(x_i)}`, 'Mise à jour : y h = +1 si bien classé (le poids baisse), −1 si mal classé (le poids monte).')]),
      S('ada-ex1', 'AdaBoost : exemple simplifié', [
        P(R`<p>Classification binaire, \(y_i\in\{-1,+1\}\), \(i=1,\dots,5\).</p>` + ul([R`\(w_i^{(t)}\) : le poids de l’observation \(i\) à l’itération \(t\)`, R`\(h_t(x)\) : le classifieur faible à l’itération \(t\)`, R`\(\alpha_t\) : le poids associé au classifieur faible`]) +
          R`<p><strong>1. Initialisation des poids.</strong> À \(t=1\), poids uniformes : \(w_i^{(1)}=\tfrac15=0{,}2\).</p>`),
        T([R`\(i\)`, R`\(y_i\)`, R`\(w_i^{(1)}\)`], [['1', '+1', '0,2'], ['2', '+1', '0,2'], ['3', '−1', '0,2'], ['4', '−1', '0,2'], ['5', '+1', '0,2']])]),
      S('ada-ex2', 'Premier classifieur faible et erreur pondérée', [
        P(R`<p><strong>2. Premier classifieur faible.</strong> Supposons que \(h_1\) produise les prédictions du tableau.</p>`),
        T([R`\(i\)`, R`\(y_i\)`, R`\(h_1(x_i)\)`, 'Correct ?'], [['1', '+1', '+1', 'Oui'], ['2', '+1', '−1', 'Non'], ['3', '−1', '−1', 'Oui'], ['4', '−1', '+1', 'Non'], ['5', '+1', '+1', 'Oui']]),
        P(R`<p><strong>3. Erreur pondérée.</strong> Les observations mal classées sont 2 et 4 :</p>`),
        F(R`\varepsilon_1=\sum_{i=1}^{5}w_i^{(1)}\,\mathbb 1\big(h_1(x_i)\neq y_i\big)=0{,}2+0{,}2=0{,}4`)]),
      S('ada-ex3', 'Poids du classifieur et mise à jour', [
        P(R`<p><strong>4. Poids du classifieur.</strong></p>`),
        F(R`\alpha_1=\frac12\ln\Big(\frac{1-\varepsilon_1}{\varepsilon_1}\Big)=\frac12\ln\Big(\frac{0{,}6}{0{,}4}\Big)\approx0{,}203`),
        P(R`<p><strong>5. Mise à jour des poids.</strong> \(w_i^{(2)}\propto w_i^{(1)}\exp(-\alpha_1y_ih_1(x_i))\), avec \(y_ih_1(x_i)=+1\) si l’observation est bien classée, \(-1\) sinon.</p>`),
        T([R`\(i\)`, R`\(y_ih_1(x_i)\)`, 'Expression', 'Poids non normalisé'], [['1', '+1', R`\(0{,}2\,e^{-0{,}203}\)`, '0,163'], ['2', '−1', R`\(0{,}2\,e^{+0{,}203}\)`, '0,245'], ['3', '+1', R`\(0{,}2\,e^{-0{,}203}\)`, '0,163'], ['4', '−1', R`\(0{,}2\,e^{+0{,}203}\)`, '0,245'], ['5', '+1', R`\(0{,}2\,e^{-0{,}203}\)`, '0,163']])]),
      S('ada-ex4', 'Poids normalisés', [
        P('<p>La constante de normalisation est :</p>'),
        F(R`Z=\sum_{i=1}^{5}w_i^{(1)}e^{-\alpha_1y_ih_1(x_i)}\approx0{,}980`),
        P(R`<p><strong>6. Poids normalisés.</strong> \(w_i^{(2)}=\frac1Z\,w_i^{(1)}e^{-\alpha_1y_ih_1(x_i)}\)</p>`),
        T([R`\(i\)`, R`\(w_i^{(2)}\)`], [['1', '0,167'], ['2', '0,250'], ['3', '0,167'], ['4', '0,250'], ['5', '0,167']]),
        C('À retenir', '<p>Les observations mal classées (2 et 4) reçoivent désormais un poids plus élevé, ce qui incite le classifieur suivant à se concentrer sur ces exemples.</p>')])
    ]);

  /* ================= 3 bis. Séquentiels par gradient ================= */
  const gradient = lesson('ens-gradient', 'Gradient boosting et XGBoost', 12,
    'Chaque nouvel arbre apprend ce qui reste à corriger : les résidus.',
    'Dérouler deux tours de gradient boosting sur 4 valeurs et dire ce que change le λ de XGBoost.',
    'Le gradient boosting change la cible (les résidus) ; XGBoost freine les corrections fondées sur peu de points.',
    'Qu’apprend chaque nouvel arbre du gradient boosting ?', [
      S('gb-golf', 'Gradient boosting : l’idée', [{type: 'ens-golf-story'}]),
      S('gb-idee', 'Gradient boosting : le principe', [
        P(ul([R`Premier modèle : la moyenne \(\bar y\)`, R`On calcule les <strong>résidus</strong> : \(r_i=y_i-\text{prédiction}\) (ce qui reste à corriger)`, 'Un petit arbre apprend ces résidus', R`On ajoute une <strong>partie</strong> de sa correction (pas \(\nu\), par ex. 0,5), puis on recommence`]), 'Gradient boosting'),
        C('À retenir : différence avec AdaBoost', '<p>AdaBoost change les <strong>poids</strong> des observations ; le gradient boosting change la <strong>cible</strong> : chaque arbre apprend les erreurs restantes.</p>')]),
      S('gb-ex1', 'Gradient boosting : exemple simplifié', [
        P(R`<p>On veut prédire le <strong>prix de 4 maisons</strong> : 2, 4, 6 et 12.</p><p><strong>1. On commence simplement.</strong> On prédit la <strong>moyenne</strong> pour toutes : \(\frac{2+4+6+12}{4}=6\).</p><p><strong>2. On regarde les erreurs (les résidus).</strong> Résidu = vrai prix − prédiction.</p><p><strong>3. Un petit arbre devine ces erreurs.</strong> Une seule question : « petite maison (A, B, C) ou grande (D) ? » Petites : erreur d’environ \(-2\) (moyenne de \(-4,-2,0\)) ; grande : \(+6\).</p>`),
        T(['Maison', 'Vrai prix', 'Prédit', 'Erreur', 'Arbre'], [['A', '2', '6', '−4', '−2'], ['B', '4', '6', '−2', '−2'], ['C', '6', '6', '0', '−2'], ['D', '12', '6', '+6', '+6']]),
        C('À retenir', '<p>L’arbre ne prédit pas le prix : il prédit <strong>de combien corriger</strong>.</p>')]),
      S('gb-ex2', 'Gradient boosting : on corrige à moitié', [
        FIG('gb-maisons.svg', 'Les 4 maisons : la prédiction constante F0 = 6, puis F1 en escalier (5, 5, 5, 9) après un arbre corrigé à moitié'),
        P(R`<p><strong>4. On corrige, mais seulement à moitié</strong> (\(\nu=0{,}5\)) : nouvelle prédiction = 6 + 0,5 × arbre.</p>`),
        T(['Maison', 'Vrai prix', 'Avant', 'Après', 'Nouvelle erreur'], [['A', '2', '6', '6 − 1 = 5', '−3'], ['B', '4', '6', '5', '−1'], ['C', '6', '6', '5', '+1'], ['D', '12', '6', '6 + 3 = 9', '+3']]),
        C('À retenir', R`<p><strong>5. On recommence</strong> : un nouvel arbre apprend les erreurs \(-3,-1,+1,+3\), on corrige encore à moitié… Erreur quadratique moyenne : <strong>14 → 5 → 2</strong>.</p>`)]),
      S('xgb', 'XGBoost', [
        P(R`<p>Le <strong>même</strong> gradient boosting, avec trois garde-fous contre le sur-apprentissage :</p>` + ol([
          R`<strong>Des arbres modestes</strong> : chaque feuille en plus coûte (\(\gamma\)), et les corrections trop grandes sont freinées (\(\lambda\), comme Ridge)`,
          '<strong>Du hasard</strong>, comme une forêt : chaque arbre ne voit qu’une partie des lignes et des colonnes',
          '<strong>Arrêt précoce</strong> : on arrête d’ajouter des arbres quand l’erreur de validation ne baisse plus']) +
          '<p>Très rapide : souvent le premier choix sur des données en tableau.</p>' +
          '<pre><code>from xgboost import XGBClassifier\n\nxgb = XGBClassifier(\n    n_estimators=500,       # nombre max d’arbres\n    learning_rate=0.1,      # le pas ν\n    max_depth=3,            # petits arbres\n    subsample=0.8,          # 80 % des lignes\n    colsample_bytree=0.8,   # 80 % des colonnes\n    reg_lambda=1.0,         # λ\n    early_stopping_rounds=20)\nxgb.fit(X_train, y_train,\n        eval_set=[(X_val, y_val)])</code></pre>', 'XGBoost = eXtreme Gradient Boosting')]),
      S('xgb-ex', 'XGBoost : exemple simplifié', [
        P(R`<p>On reprend <strong>les 4 maisons</strong> et le premier arbre : petites (A, B, C) / grande (D).</p><p><strong>Gradient boosting :</strong> une feuille prédit la <strong>moyenne</strong> de ses erreurs = somme ÷ nombre de points.</p><p><strong>XGBoost :</strong> on divise par <strong>nombre de points + λ</strong>. Avec \(\lambda=1\), c’est comme ajouter à chaque feuille <strong>un point imaginaire d’erreur 0</strong>.</p>`),
        T(['Feuille', 'Erreurs', 'Gradient boosting', 'XGBoost (λ = 1)'], [['A, B, C', '−4, −2, 0', '−6 ÷ 3 = −2', '−6 ÷ 4 = −1,5'], ['D', '+6', '6 ÷ 1 = 6', '6 ÷ 2 = 3']]),
        C('À retenir', '<p>Grosse feuille (3 maisons) : −2 devient −1,5, elle bouge peu. Feuille d’<strong>une seule maison</strong> : 6 devient 3, sa correction est divisée par deux. XGBoost se méfie d’une feuille qui repose sur un seul point (peut-être du bruit).</p>')])
    ]);

  /* ================= 4. Agrégation des prédictions ================= */
  const agregation = lesson('ens-agregation', 'Agrégation des prédictions', 8,
    'Moyenne, vote majoritaire, vote pondéré : et quand tout cela échoue.',
    'Comparer bagging et boosting et reconnaître les situations où un ensemble n’aide pas.',
    'Bagging : parallèle, variance ↓, peu sensible au bruit. Boosting : séquentiel, biais ↓, sensible au bruit.',
    'Vos données sont très bruitées : bagging ou boosting ?', [
      S('agr-schema', 'Agrégation des prédictions', [
        P(R`<p>Les approches étudiées reposent toutes sur le même schéma :</p>` + ul([R`Construire un grand nombre de modèles simples \(\{g_1,g_2,\dots,g_M\}\)`, 'Combiner leurs prédictions']) +
          R`<p><strong>Régression</strong> : \(\hat f(x)=\frac1M\sum_{m=1}^{M}g_m(x)\). <strong>Classification</strong> : vote majoritaire ou vote pondéré.</p>`),
        C('Question', R`<p>Pourquoi l’agrégation améliore-t-elle les performances ? Comment construire les \(g_k\) pour que \(\hat h\) soit performant ?</p>`)]),
      S('agr-vote', 'Classifieurs par vote (Voting Classifiers)', [
        P('<p>On dispose de plusieurs classifieurs entraînés indépendamment. Chaque modèle est imparfait mais raisonnablement performant. Pour une nouvelle observation, chaque classifieur prédit une classe ; la prédiction finale est obtenue par <strong>vote majoritaire</strong>.</p>'),
        {type: 'figures', items: [
          {src: 'assets/lecture4/vote-diversite.png', alt: 'Plusieurs prédicteurs divers : régression logistique, SVM, forêt aléatoire'},
          {src: 'assets/lecture4/vote-majoritaire.png', alt: 'Les prédictions 1, 1, 2, 1 donnent la prédiction de l’ensemble 1 par vote majoritaire'}]},
        C('À retenir', '<p>L’agrégation est efficace uniquement si les modèles sont <strong>diversifiés</strong>.</p>')]),
      S('agr-compare', 'Bagging vs Boosting', [
        T(['', 'Bagging', 'Boosting'], [['Entraînement', 'Parallèle', 'Séquentiel'], ['Effet principal', 'Variance ↓', 'Biais ↓'], ['Sensibilité au bruit', 'Faible', 'Élevée']])]),
      S('agr-echecs', 'Quand les ensembles échouent ?', [
        C('Attention', ul(['Données peu nombreuses', 'Modèles trop corrélés', 'Données fortement bruitées (boosting)'])),
        {type: 'references', links: [
          {label: 'Breiman (1996), Bagging predictors', url: 'https://doi.org/10.1007/BF00058655'},
          {label: 'Breiman (2001), Random Forests', url: 'https://doi.org/10.1023/A:1010933404324'},
          {label: 'Freund, Schapire (1997), A decision-theoretic generalization of on-line learning and an application to boosting', url: 'https://doi.org/10.1006/jcss.1997.1504'},
          {label: 'Friedman (2001), Greedy function approximation: a gradient boosting machine', url: 'https://doi.org/10.1214/aos/1013203451'},
          {label: 'Chen, Guestrin (2016), XGBoost: A Scalable Tree Boosting System', url: 'https://doi.org/10.1145/2939672.2939785'},
          {label: 'scikit-learn · Méthodes d’ensemble', url: 'https://scikit-learn.org/stable/modules/ensemble.html'}]}])
    ]);

  window.SID34_CHAPTER_4 = {
    id: 'ensembles', number: '04', title: 'Agrégation',
    subtitle: 'Bagging, forêts aléatoires, AdaBoost, gradient boosting et XGBoost.',
    duration: 90, slideCount: number,
    lessons: [principes, bagging, adaboost, gradient, agregation]
  };
})();
