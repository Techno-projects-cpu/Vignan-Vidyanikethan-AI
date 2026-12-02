package ai.vignan.study;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ClipData;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.net.Uri;
import android.graphics.Color;
import android.view.View;
import android.webkit.*;
import android.widget.*;

/** Same deployed backend; no native JS bridge, embedded API keys or TLS bypass. */
public class MainActivity extends Activity {
 private static final String HOME="https://vignan-vidyanikethan-ai-1.onrender.com/";
 private static final int PICK_FILES=10;
 private static final long MAX_UPLOAD_BYTES=50_000_000L;
 private WebView web;
 private ProgressBar progress;
 private TextView status;
 private boolean local=false;
 private boolean pageFailed=false;
 private ValueCallback<Uri[]> chooser;
 private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
  layout.setFitsSystemWindows(true);layout.setBackgroundColor(Color.rgb(250,250,248));
  LinearLayout bar=new LinearLayout(this);bar.setGravity(android.view.Gravity.CENTER_VERTICAL);bar.setPadding(dp(12),dp(6),dp(12),dp(6));
  ImageView logo=new ImageView(this);logo.setImageResource(ai.vignan.study.R.drawable.vignan_logo);logo.setContentDescription("Vignan Vidyanikethan AI logo");
  bar.addView(logo,new LinearLayout.LayoutParams(dp(40),dp(40)));
  LinearLayout brand=new LinearLayout(this);brand.setOrientation(LinearLayout.VERTICAL);brand.setPadding(dp(8),0,dp(4),0);
  TextView title=new TextView(this);title.setText("Vignan AI");title.setTextSize(17);title.setTypeface(null,android.graphics.Typeface.BOLD);title.setTextColor(Color.rgb(17,17,17));brand.addView(title);
  status=new TextView(this);status.setTextSize(11);status.setTextColor(Color.rgb(65,75,72));brand.addView(status);
  bar.addView(brand,new LinearLayout.LayoutParams(0,-2,1));
  Button online=new Button(this);online.setText("Retry");online.setTextSize(12);online.setContentDescription("Open online AI or retry connection");online.setOnClickListener(v->openWebsite());bar.addView(online);
  Button offline=new Button(this);offline.setText("Offline");offline.setTextSize(12);offline.setContentDescription("Open bundled offline study notes, not AI");offline.setOnClickListener(v->openOffline());bar.addView(offline);
  layout.addView(bar);
  progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(100);layout.addView(progress,new LinearLayout.LayoutParams(-1,dp(3)));
  web=new WebView(this);web.setBackgroundColor(Color.rgb(250,250,248));layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(layout);
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(true);
  web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri uri=request.getUrl();
    if(!local && "https".equals(uri.getScheme()) && "vignan-vidyanikethan-ai-1.onrender.com".equals(uri.getHost()))return false;
    if(request.isForMainFrame() && ("https".equals(uri.getScheme())||"http".equals(uri.getScheme()))){try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception ignored){Toast.makeText(MainActivity.this,"No browser available for this link",Toast.LENGTH_SHORT).show();}}
    return true;
   }
   @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){pageFailed=false;}
   @Override public void onPageFinished(WebView view,String url){if(!pageFailed)status.setText(local?"Offline · notes only":"Online study workspace");}
   @Override public void onReceivedError(WebView view,WebResourceRequest req,WebResourceError err){if(req.isForMainFrame()&&!local){Toast.makeText(MainActivity.this,"Connection unavailable. Showing offline notes; tap Retry for online AI.",Toast.LENGTH_LONG).show();openOffline();}}
   @Override public void onReceivedHttpError(WebView view,WebResourceRequest req,WebResourceResponse response){if(req.isForMainFrame()){pageFailed=true;status.setText("Server unavailable · tap Retry");}}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onProgressChanged(WebView view,int value){progress.setProgress(value);progress.setVisibility(value<100?View.VISIBLE:View.GONE);}
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("*/*");
    pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","application/vnd.openxmlformats-officedocument.presentationml.presentation","application/vnd.openxmlformats-officedocument.wordprocessingml.document","text/*","application/json"});
    pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
    try{startActivityForResult(pick,PICK_FILES);}catch(Exception e){chooser.onReceiveValue(null);chooser=null;Toast.makeText(MainActivity.this,"No file picker available",Toast.LENGTH_SHORT).show();}return true;
   }
  });
  if(saved!=null && !saved.getBoolean("local",false) && web.restoreState(saved)!=null){status.setText("Restoring workspace…");}
  else if(saved!=null && saved.getBoolean("local",false))openOffline();else openWebsite();
 }
 private void openWebsite(){local=false;status.setText("Connecting to online AI…");web.loadUrl(HOME);}
 private void openOffline(){local=true;status.setText("Offline · notes only");try(java.io.InputStream in=getAssets().open("offline.html");java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){
  byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
  web.loadDataWithBaseURL("https://offline.vignan.invalid/",out.toString("UTF-8"),"text/html","UTF-8",null);
 }catch(Exception e){Toast.makeText(this,"Offline guide unavailable",Toast.LENGTH_LONG).show();}}
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);if(request!=PICK_FILES||chooser==null)return;
  ValueCallback<Uri[]> callback=chooser;chooser=null;
  if(result!=RESULT_OK||data==null){callback.onReceiveValue(null);return;}
  ClipData clips=data.getClipData();int count=clips!=null?clips.getItemCount():(data.getData()!=null?1:0);
  if(count<1||count>10){Toast.makeText(this,"Choose 1–10 books, up to 50 MB total",Toast.LENGTH_LONG).show();callback.onReceiveValue(null);return;}
  Uri[] uris=new Uri[count];long total=0;
  try{
   for(int i=0;i<count;i++){
    uris[i]=clips!=null?clips.getItemAt(i).getUri():data.getData();
    if(uris[i]==null||!"content".equals(uris[i].getScheme()))throw new IllegalArgumentException("Use the system document picker");
    try(Cursor cursor=getContentResolver().query(uris[i],new String[]{OpenableColumns.SIZE},null,null,null)){
     if(cursor!=null&&cursor.moveToFirst()&&!cursor.isNull(0)){long size=cursor.getLong(0);if(size>MAX_UPLOAD_BYTES||size<0)throw new IllegalArgumentException("50 MB maximum per upload");total+=size;}
    }
    if(total>MAX_UPLOAD_BYTES)throw new IllegalArgumentException("50 MB maximum per upload");
   }
   // The web importer rechecks actual File sizes, including unknown provider sizes.
   callback.onReceiveValue(uris);
  }catch(Exception error){Toast.makeText(this,"Choose accessible files, up to 10 books and 50 MB total",Toast.LENGTH_LONG).show();callback.onReceiveValue(null);}
 }
 @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putBoolean("local",local);if(!local)web.saveState(out);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override public void onDestroy(){if(chooser!=null){chooser.onReceiveValue(null);chooser=null;}web.stopLoading();web.destroy();super.onDestroy();}
}
