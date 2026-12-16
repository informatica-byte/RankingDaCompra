(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.RDCVideoPlayback=factory();
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function create({start,stop,change}) {
    let active=null, playing=null, automatic=true, visible=true, paused=false;
    const halt=()=>{stop();playing=null;};
    const resume=()=>{if(active&&automatic&&visible&&!paused&&playing!==active){playing=active;start(active,false);}};
    return {
      select(card){
        if(card!==active){halt();active=card;paused=false;if(card)change(card);}
        resume();
      },
      manual(card){halt();active=card;paused=false;change(card);if(visible){playing=card;start(card,false);}},
      pause(){halt();paused=true;},
      setAutomatic(value){automatic=Boolean(value);if(!automatic)halt();else{paused=false;resume();}},
      setVisible(value){visible=Boolean(value);if(!visible)halt();else resume();},
      clear(){halt();active=null;paused=false;}
    };
  }
  return {create};
});
