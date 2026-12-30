// The last 352 pixels of the kitchen texture carry the two stocks
// and the inner rim. Every pattern is attached to the local geometry.
export const kitchenLight = `
 if (kind>=52.&&kind<=64.) {
    vec2 uv=faceUV.xy;
    vec2 uvSize=fwidth(uv);
    float nearDetail=1.-smoothstep(.004,.045,w);
    vec3 bounced=source+vec3(.183,.159,.131)*(.47+.53*daylight);
    vec3 ray=reflect(-viewRay,n);
    float stripe=1.-smoothstep(.009,.065+min(w,.14),abs(ray.y-.77));
    float high=pow(max(.0001,dot(n,halfRay)),38.);
    float edgeLight=pow(abs(dot(normalize(ray.xz+vec2(.0001)),vec2(.868,.4966))),32.);
    float glint=pow(max(.0,dot(ray,vec3(.458,.827,.326))),115.);
    if(kind==57.||kind==63.){
        float k=floor(key+.5);
        vec2 unit=clamp(uv,vec2(0.),vec2(1.));
        vec2 a=vec2(84.*mod(k,8.)+4.5,256.*floor(k/8.)+6.5)+vec2(75.,243.)*vec2(unit.x,1.-unit.y);
        if(k==7.)a.y=128.+(0.5-unit.y)*75.;
        vec3 printColour=texture2D(pantryMap,vec2(a.x,768.-a.y)/vec2(1024.,768.)).rgb;
        float inlet=smoothstep(.0,.053,min(unit.x,1.-unit.x));
        outgoingLight=printColour*(outgoingLight*(.72+.28*inlet)+.046*ignition);
        if(kind==63.)outgoingLight+=bounced*(.15*stripe+.12*high+glint);
    }else if(kind==58.){
        // Woven steel. Fade the holes before individual wires alias.
        vec2 p=uv*181.;
        vec2 q=abs(fract(p)-.5);
        vec2 aa=clamp(uvSize*87.,vec2(.01),vec2(.48));
        vec2 line=1.-smoothstep(.078-aa,.117+aa,q);
        line=mix(line,vec2(.185),smoothstep(.18,.48,aa));
        float wire=1.-(1.-line.x)*(1.-line.y);
        vec3 shadow=vec3(.047,.031,.023)*(.62+.38*ignition);
        outgoingLight=mix(shadow,outgoingLight*.63+bounced*(.15+.61*edgeLight+stripe*.18+.2*high),wire);
    }else if(kind==62.){
        vec2 p=uv*vec2(67.,95.);
        p.x+=.48*mod(floor(p.y),2.);
        vec2 grain=fract(p)-.5;
        float spot=1.-smoothstep(.31,.5,length(grain));
        float cut=1.-smoothstep(.018,.19,abs(grain.x+.25*grain.y));
        outgoingLight*=.36+.56*spot+.39*micro.g-.29*cut;
        outgoingLight+=bounced*(.019+.087*rim+.25*edgeLight+.35*stripe+.51*high);
    }else if(kind==56.||kind==61.||kind==64.){
        vec2 d=2.*(uv-.5);
        float dist=length(d);
        float rimEdge=smoothstep(.82,1.,dist);
        vec3 sauce=texture2D(pantryMap,vec2((685.+326.*uv.x)/1024.,1.-(13.+326.*uv.y+352.*step(.5,key))/768.)).rgb;
        if(kind==56.)outgoingLight*=sauce*1.41;
        if(kind==61.)outgoingLight=mix(outgoingLight,outgoingLight*sauce, .33);
        vec3 jitter=texture2D(patina,uv*.39).rgb-.5;
        float sparkling=pow(clamp(.46+1.41*jitter.g+.728*jitter.r,0.,1.),7.);
        float image=abs(dot(uv,vec2(.626,.78))-.873+jitter.g*.043);
        outgoingLight*=1.-rimEdge*.65;
        outgoingLight+=bounced*(.065*rim+.062*high+.17*rimEdge*smoothstep(.88,.96,dist)+
           (kind==64.?.12:.29)*sparkling*nearDetail+(.079+.42*rim*rim)*(1.-smoothstep(.008,.066,image)));
    }else if(kind==54.){
        vec3 ridge=texture2D(patina,uv*.41).rgb-.5;
        float spec=pow(clamp(.28+ridge.g*1.71+ridge.r*.69+.42*edgeLight,0.,1.),5.);
        outgoingLight=outgoingLight*(.71+ridge.r+.91*ridge.g)+bounced*(.009+.16*high+.49*spec*nearDetail+.49*glint);
    }else if(kind==55.||kind==59.||kind==53.){
        vec3 detail=texture2D(patina,(houseP.xy+houseP.zz*vec2(-.37,.91))*.94).rgb-.5;
        float sugar=smoothstep(.11,.41,detail.b+detail.r*.78);
        outgoingLight*=1.09+.36*detail.r+.28*detail.b;
        if(kind==59.)outgoingLight*=1.-.84*sugar;
        outgoingLight+=bounced*(.69*high+.17*rim*rim+.64*glint+.30*stripe+.069*sugar);
        if(kind==53.)outgoingLight+=bounced*(.15*edgeLight+1.94*glint+.54*stripe*stripe);
    }else{
        if(kind==60.){
           float u=uv.x*4.;
           vec2 st=vec2((672.+352.*fract(u))/1024.,(.5+62.*clamp(uv.y,0.,1.))/768.);
           vec3 frets=textureGrad(pantryMap,st,dFdx(uv)*vec2(1.375,.081),dFdy(uv)*vec2(1.375,.081)).rgb;
           outgoingLight*=mix(vec3(.86,.61,.41),frets,1.-smoothstep(.023,.098,uvSize.x));
        }
        outgoingLight*=.96+.16*micro.b;
        outgoingLight+=bounced*(.009+.21*rim*rim+.51*high+.22*edgeLight+.49*glint+.24*stripe);
    }
 }
`;
