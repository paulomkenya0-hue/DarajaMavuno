import locations from '../data/maeneo.json';

function fillSelect(select, placeholder, values) {
  const options = [...values].sort((a, b) => a.localeCompare(b, 'sw'));
  select.replaceChildren(new Option(placeholder, ''), ...options.map(value => new Option(value, value)));
  select.disabled = options.length === 0;
}

export function bindRegistrationLocation(form) {
  const { region, district, council, ward, village } = form.elements;

  fillSelect(region, 'Chagua mkoa', Object.keys(locations));

  function refreshWards() {
    fillSelect(ward, 'Chagua kata au shehia', locations[region.value]?.[district.value]?.[council.value] ?? []);
  }

  function refreshCouncils() {
    fillSelect(council, 'Chagua halmashauri', Object.keys(locations[region.value]?.[district.value] ?? {}));
    if (council.options.length === 2) council.selectedIndex = 1;
    refreshWards();
  }

  function refreshDistricts() {
    fillSelect(district, 'Chagua wilaya', Object.keys(locations[region.value] ?? {}));
    refreshCouncils();
  }

  region.addEventListener('change', refreshDistricts);
  district.addEventListener('change', refreshCouncils);
  council.addEventListener('change', refreshWards);
  refreshDistricts();

  return () => ({
    region: region.value,
    district: district.value,
    council: council.value,
    ward: ward.value,
    village: village.value.trim(),
  });
}
