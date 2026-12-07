// État réactif partagé par les composants. La partie (G) et le paramétrage (setup) restent des objets ordinaires,
// modifiés par les actions nommées : chaque render() de l'interface augmente `ver`, et les composants relisent alors l'état.
export const ui = $state({ ver: 0 });
