export const GetAncestorImageLink = (imageLink, gender) => {

    let ancestorImage;

    if (imageLink) {
        ancestorImage = 'iom'
    } else {
        if (gender === 'm') {
            ancestorImage = '../src/assets/placeholders/male-placeholder-round.png';
        } else {
            ancestorImage = '../src/assets/placeholders/female-placeholder-round.png';
        }
    }

    return ancestorImage;
}