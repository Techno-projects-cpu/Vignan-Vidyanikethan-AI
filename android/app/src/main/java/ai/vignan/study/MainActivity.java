package ai.vignan.study;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;

/** Preview wrapper: same deployed origin, no JavaScript/native bridge or TLS bypass. */
public class MainActivity extends Activity {
 private static final String HOME="https://vignan-vidyanikethan-ai-1.onrender.com/";
 private WebView web;
 private boolean local=false;
 private android.webkit.ValueCallback<Uri[]> chooser;
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
  LinearLayout bar=new LinearLayout(this);
  Button online=new Button(this);online.setText("Website / retry");online.setOnClickListener(v->openWebsite());
  Button offline=new Button(this);offline.setText("Offline study");offline.setOnClickListener(v->openOffline());
  bar.addView(online);bar.addView(offline);layout.addView(bar);
  web=new WebView(this);layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(layout);
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
  web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri uri=request.getUrl();
    if(!local && "https".equals(uri.getScheme()) && "vignan-vidyanikethan-ai-1.onrender.com".equals(uri.getHost()))return false;
    if("https".equals(uri.getScheme())||"http".equals(uri.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception ignored){}}
    return true;
   }
   @Override public void onReceivedError(WebView view,WebResourceRequest req,WebResourceError err){if(req.isForMainFrame()&&!local)openOffline();}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("*/*");
    pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","text/plain"});
    try{startActivityForResult(pick,10);}catch(Exception e){chooser.onReceiveValue(null);chooser=null;}return true;
   }
  });
  openWebsite();
 }
 private void openWebsite(){local=false;web.loadUrl(HOME);}
 private void openOffline(){local=true;try{
  java.io.InputStream in=getAssets().open("offline.html");java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1)out.write(b,0,n);in.close();
  web.loadDataWithBaseURL("https://offline.vignan.invalid/",out.toString("UTF-8"),"text/html","UTF-8",null);
 }catch(Exception e){Toast.makeText(this,"Offline guide unavailable",Toast.LENGTH_LONG).show();}}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==10&&chooser!=null){chooser.onReceiveValue(result==RESULT_OK&&data!=null?new Uri[]{data.getData()}:null);chooser=null;}}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override public void onDestroy(){if(chooser!=null)chooser.onReceiveValue(null);web.destroy();super.onDestroy();}
}
