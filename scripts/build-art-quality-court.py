from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates
import sys,json
source=Image.open(sys.argv[1]).convert('RGB')
# W07 is a documented original 600x660 raster. Rectify its court plane to PR61.
# Keep the actual court lines, net, glass and surroundings; piecewise registration only.
ys=np.array([0,48,86,126,174,185,239,288,312,330],dtype=float)
srcY=np.array([0,62,93,115.5,165.5,182.5,241,285,317.5,330],dtype=float)
Y,X=np.indices((660,600),dtype=float); y=Y/2; x=X/2
v=np.interp(y,ys,srcY)
# Registered floor and glass edge pairs. The foreground apron remains full width.
targetLeft=np.interp(y,[0,48,86,126,174,185,239,288,312,330],[82,82,82,71,56,56,41,28,28,28])
sourceLeft=np.interp(v,[0,62,93,115.5,165.5,182.5,241,285,317.5,330],[75,75,75,68,48,48,28,10,10,10])
u=np.where(x<targetLeft,x/targetLeft*sourceLeft,np.where(x>300-targetLeft,300-(300-x)/targetLeft*sourceLeft,150+(x-150)*(150-sourceLeft)/(150-targetLeft)))
arr=np.asarray(source); out=np.stack([map_coordinates(arr[:,:,i],[np.clip(2*v,0,659),np.clip(2*u,0,599)],order=1,mode='nearest') for i in range(3)],axis=-1).astype('uint8')
Image.fromarray(out).save(sys.argv[2],format='WEBP',quality=94,method=6)
