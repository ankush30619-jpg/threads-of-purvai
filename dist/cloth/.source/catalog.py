from pathlib import Path
import json

BASE = Path(__file__).resolve().parent.parent
PALETTE = {
    'champagne': ('Champagne', '#d3b68d', 'Beige'), 'oat': ('Oat', '#c8bdab', 'Beige'),
    'sandstone': ('Sandstone', '#b6a18a', 'Beige'), 'almond': ('Almond', '#c4a58f', 'Beige'),
    'biscuit': ('Biscuit', '#b19572', 'Beige'), 'camel': ('Camel', '#ac8057', 'Brown'),
    'ecru': ('Ecru', '#e9e2d3', 'White'), 'porcelain': ('Porcelain', '#f1eee4', 'White'),
    'chalk': ('Chalk', '#dfddd3', 'White'), 'pearl': ('Pearl', '#cfcac1', 'Grey'),
    'silver': ('Silver', '#aaa9a7', 'Grey'), 'pewter': ('Pewter', '#767572', 'Grey'),
    'granite': ('Granite', '#67696c', 'Grey'), 'graphite': ('Graphite', '#505055', 'Grey'),
    'charcoal': ('Charcoal', '#4a4847', 'Grey'), 'slate': ('Slate', '#616b72', 'Grey'),
    'ash': ('Ash', '#9b9992', 'Grey'), 'onyx': ('Onyx', '#272626', 'Black'),
    'ink': ('Ink', '#272d3c', 'Blue'), 'midnight': ('Midnight', '#30364a', 'Blue'),
    'navy': ('Navy', '#303d56', 'Blue'), 'prussian': ('Prussian', '#30465a', 'Blue'),
    'denim': ('Denim', '#50677d', 'Blue'), 'lapis': ('Lapis', '#426598', 'Blue'),
    'cornflower': ('Cornflower', '#8ca6c1', 'Blue'), 'ice': ('Ice Blue', '#c3d0d7', 'Blue'),
    'atlantic': ('Atlantic', '#38595e', 'Green'), 'pine': ('Pine', '#384c43', 'Green'),
    'forest': ('Forest', '#3b5545', 'Green'), 'olive': ('Olive', '#75775e', 'Green'),
    'moss': ('Moss', '#78806b', 'Green'), 'sage': ('Sage', '#a8b0a0', 'Green'),
    'eucalyptus': ('Eucalyptus', '#829b8b', 'Green'), 'seafoam': ('Seafoam', '#b0c5bc', 'Green'),
    'celadon': ('Celadon', '#bdc6a9', 'Green'), 'rosewood': ('Rosewood', '#9b6d71', 'Pink'),
    'blush': ('Blush', '#d7b6ac', 'Pink'), 'petal': ('Petal', '#d1a7a3', 'Pink'),
    'azalea': ('Azalea', '#b97886', 'Pink'), 'garnet': ('Garnet', '#783e46', 'Red'),
    'merlot': ('Merlot', '#643b45', 'Red'), 'claret': ('Claret', '#814453', 'Red'),
    'terracotta': ('Terracotta', '#ab755d', 'Brown'), 'russet': ('Russet', '#925e49', 'Brown'),
    'cinnamon': ('Cinnamon', '#9c7258', 'Brown'), 'umber': ('Umber', '#765c50', 'Brown'),
    'espresso': ('Espresso', '#554741', 'Brown'), 'chocolate': ('Chocolate', '#635048', 'Brown'),
    'aubergine': ('Aubergine', '#624859', 'Purple'), 'fig': ('Fig', '#76536b', 'Purple'),
    'mauve': ('Mauve', '#ae96a6', 'Purple'), 'lavender': ('Lavender', '#b6acc5', 'Purple'),
    'butter': ('Butter', '#dec887', 'Yellow'), 'ochre': ('Ochre', '#b99b61', 'Yellow')}
# Name, short display name, material, repeat family for an exterior rendering,
# design on the swatch, season, hand/finish, indicative supplement, colourways.
FAMILIES = [
    ('crepe','Signature crêpe','Crêpe','Viscose blend','plain','Solid','All seasons','Soft matte',0,'champagne porcelain sage ink petal onyx lapis merlot blush eucalyptus azalea aubergine'),
    ('twill','Worsted twill','Twill','Wool blend','twill','Solid','All seasons','Smooth worsted',12,'midnight onyx biscuit navy claret pewter pine camel cornflower denim ecru espresso'),
    ('flannel','Mélange flannel','Flannel','Wool blend','plain','Mélange','Autumn / winter','Soft brushed',21,'charcoal slate ash navy espresso moss rosewood garnet oat graphite prussian chocolate'),
    ('linen','Slub linen','Linen','Linen','plain','Slub','Spring / summer','Dry textured',16,'oat ecru sandstone ice sage atlantic almond terracotta olive blush cornflower butter'),
    ('herringbone','Fine herringbone','Herringbone','Wool blend','herringbone','Herringbone','Autumn / winter','Dry tailored',24,'graphite biscuit granite navy pine merlot ash camel chocolate slate ecru mauve'),
    ('birdseye','Birdseye suiting','Birdseye','Wool blend','plain','Birdseye','All seasons','Fine textured',17,'navy charcoal prussian pewter ecru merlot espresso olive slate ink atlantic sandstone'),
    ('hopsack','Open hopsack','Hopsack','Wool blend','plain','Basketweave','Spring / summer','Open textured',19,'midnight camel pine ecru lapis charcoal moss ochre terracotta slate chocolate blue'),
    ('glen','Glen check','Glen Check','Wool blend','check','Check','Autumn / winter','Soft tailored',30,'granite oat umber navy ash olive espresso merlot slate graphite biscuit forest'),
    ('pinstripe','Chalk pinstripe','Pinstripe','Wool blend','pinstripe','Pinstripe','All seasons','Soft tailored',18,'ink charcoal prussian graphite camel chocolate forest claret navy slate biscuit pewter'),
    ('houndstooth','Micro houndstooth','Houndstooth','Wool–cotton blend','check','Houndstooth','Autumn / winter','Dry textured',26,'charcoal espresso biscuit pewter pine navy umber garnet ash slate oat olive'),
    ('poplin','Cotton poplin','Poplin','Cotton','plain','Solid','Spring / summer','Crisp smooth',0,'porcelain ice cornflower blush ecru navy seafoam lavender celadon butter petal onyx'),
    ('satin','Fluid satin','Satin','Viscose','plain','Solid','All seasons','Soft lustre',14,'pearl champagne fig ink sage merlot mauve petal onyx ecru atlantic aubergine'),
    ('cord','Fine needlecord','Needlecord','Cotton','plain','Fine rib','Autumn / winter','Velvet rib',22,'camel olive chocolate russet navy pearl forest onyx claret sandstone umber mauve'),
    ('seersucker','Puckered seersucker','Seersucker','Cotton','pinstripe','Stripe','Spring / summer','Puckered',10,'cornflower sage ice petal oat navy eucalyptus lavender butter seafoam rosewood celadon')]
# A rare denim-blue colourway is named separately in the open-weave book.
FAMILIES[6] = (*FAMILIES[6][:-1], FAMILIES[6][-1].replace(' blue',' denim'))
PRIORITY = ['twill-midnight','flannel-charcoal','crepe-champagne','twill-navy','twill-onyx','herringbone-graphite','crepe-porcelain','hopsack-pine','linen-sage','crepe-petal','crepe-lapis','crepe-merlot','linen-oat','glen-granite','pinstripe-ink','houndstooth-espresso','poplin-ice','satin-fig','birdseye-navy','cord-camel','seersucker-cornflower']

def write_data():
    data = {'palette': PALETTE, 'families': [list(f[:-1])+[f[-1].split()] for f in FAMILIES], 'priority': PRIORITY}
    with open(BASE/'swatch-data.mjs','w') as out:
        out.write('// Studio sample palette. Monetary values are indicative euro supplements, independent of stock.\n')
        for k,v in data.items():
            out.write('export const '+k+' = '+json.dumps(v, ensure_ascii=False, separators=(',',':'))+';\n')
if __name__ == '__main__': write_data()
