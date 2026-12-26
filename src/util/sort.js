import { compare } from './compare.js';

const sort = (specificities, order = 'ASC') => {
    if (order === 'DESC') {
        return specificities.sort((s1, s2) => compare(s2, s1));
    }

    return specificities.sort(compare);
};

const sortAsc = (...specificities) => {
    return sort(specificities, 'ASC');
};

const sortDesc = (...specificities) => {
    return sort(specificities, 'DESC');
};

export { sortAsc, sortDesc };
